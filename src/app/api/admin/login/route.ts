import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const ADMIN_SECRET =
  process.env.AUTH_SECRET || "zatpat-veggies-dev-secret-change-in-prod";

function signAdminToken(adminId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ adminId, role: "OPS_ADMIN", iat: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const adminId = String(body?.adminId ?? "").trim();
    const adminPin = String(body?.adminPin ?? "").trim();

    const expectedId = process.env.ADMIN_ID || "admin";
    const expectedPin = process.env.ADMIN_PIN || "2026";

    if (adminId !== expectedId || adminPin !== expectedPin) {
      return NextResponse.json(
        { error: "Invalid Admin ID or PIN." },
        { status: 401 }
      );
    }

    const token = signAdminToken(adminId);
    const res = NextResponse.json({ ok: true });
    res.cookies.set("zv_admin_token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12, // 12 hours
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
