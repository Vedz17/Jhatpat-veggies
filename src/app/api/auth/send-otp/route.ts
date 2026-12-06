import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const AUTH_SECRET =
  process.env.AUTH_SECRET || "zatpat-veggies-dev-secret-change-in-prod";

function signChallenge(payload: object): string {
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
    const rawPhone = String(body?.phone ?? "").replace(/\D/g, "");

    if (!/^[6-9]\d{9}$/.test(rawPhone)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const challengeToken = signChallenge({ phone: rawPhone, otp, expiresAt });

    const smsApiKey = process.env.SMS_API_KEY;
    const smsSenderId = process.env.SMS_SENDER_ID || "ZATPAT";
    const smsTemplateId = process.env.SMS_TEMPLATE_ID;

    if (smsApiKey) {
      // MSG91 / Fast2SMS compatible dispatch
      if (smsTemplateId) {
        await fetch("https://control.msg91.com/api/v5/otp", {
          method: "POST",
          headers: {
            authkey: smsApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            template_id: smsTemplateId,
            mobile: `91${rawPhone}`,
            otp,
            sender: smsSenderId,
          }),
        }).catch(() => null);
      } else {
        await fetch("https://www.fast2sms.com/dev/bulkV2", {
          method: "POST",
          headers: {
            authorization: smsApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            route: "otp",
            variables_values: otp,
            numbers: rawPhone,
          }),
        }).catch(() => null);
      }
    }

    return NextResponse.json({
      ok: true,
      challengeToken,
      // Clean dev fallback when SMS_API_KEY is not configured
      demoOtp: smsApiKey ? undefined : otp,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send OTP right now." },
      { status: 500 }
    );
  }
}
