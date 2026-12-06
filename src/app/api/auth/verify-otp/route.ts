import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const AUTH_SECRET =
  process.env.AUTH_SECRET || "zatpat-veggies-dev-secret-change-in-prod";

function verifySignedToken(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(data)
    .digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function signSession(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = String(body?.phone ?? "").replace(/\D/g, "");
    const otp = String(body?.otp ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const challengeToken = String(body?.challengeToken ?? "");

    const decoded = verifySignedToken(challengeToken);
    if (!decoded) {
      return NextResponse.json(
        { error: "OTP session expired. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (Date.now() > Number(decoded.expiresAt ?? 0)) {
      return NextResponse.json(
        { error: "OTP has expired. Please resend." },
        { status: 400 }
      );
    }

    if (decoded.phone !== phone || decoded.otp !== otp) {
      return NextResponse.json(
        { error: "Invalid 6-digit OTP. Please try again." },
        { status: 401 }
      );
    }

    const user = {
      phone,
      name: name || "Zatpat Member",
      verifiedAt: new Date().toISOString(),
    };

    const sessionToken = signSession(user);
    const res = NextResponse.json({ ok: true, user });

    res.cookies.set("zv_session", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days persistent across browser restarts
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
