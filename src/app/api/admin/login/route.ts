import { NextRequest, NextResponse } from "next/server";
import { findStaffByMobile, updateStaff } from "@/lib/staffStore";
import { AdminSessionPayload, signAdminSession } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body?.adminId ?? "").trim();
    const pin = String(body?.adminPin ?? "").trim();

    const expectedOwnerId =
      process.env.OWNER_ID || process.env.ADMIN_ID || "admin";
    const expectedOwnerPin =
      process.env.OWNER_PIN || process.env.ADMIN_PIN || "2026";

    // 1. Check Master Owner credentials first
    if (identifier === expectedOwnerId && pin === expectedOwnerPin) {
      const payload: AdminSessionPayload = {
        role: "OPS_ADMIN",
        accountType: "OWNER",
        name: "Store Owner",
        roleLabel: "Super Admin",
        allowedModules: [
          "PURCHASE",
          "PACKAGING",
          "DELIVERY",
          "ANALYTICS",
          "RATES_STOCK",
          "ACCESS_CONTROL",
        ],
        iat: Date.now(),
      };
      const token = signAdminSession(payload);
      const res = NextResponse.json({ ok: true, accountType: "OWNER" });
      res.cookies.set("zv_admin_token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }

    // 2. Check StaffAccess registry by 10-digit mobile + PIN
    const cleanedMobile = identifier.replace(/\D/g, "");
    if (/^[6-9]\d{9}$/.test(cleanedMobile)) {
      const staff = findStaffByMobile(cleanedMobile);
      if (!staff || staff.pin !== pin) {
        return NextResponse.json(
          { error: "Invalid Mobile Number or PIN." },
          { status: 401 }
        );
      }
      if (staff.status === "REVOKED") {
        return NextResponse.json(
          { error: "Access Revoked by Admin. Contact Store Owner." },
          { status: 403 }
        );
      }

      updateStaff(staff.id, {
        lastActiveAt: new Date().toLocaleTimeString("en-IN", {
          hour: "numeric",
          minute: "2-digit",
        }),
      });

      const payload: AdminSessionPayload = {
        role: "OPS_ADMIN",
        accountType: "STAFF",
        name: staff.name,
        roleLabel: staff.role,
        staffId: staff.id,
        tokenVersion: staff.tokenVersion,
        allowedModules: staff.allowedModules,
        iat: Date.now(),
      };
      const token = signAdminSession(payload);
      const res = NextResponse.json({
        ok: true,
        accountType: "STAFF",
        name: staff.name,
      });
      res.cookies.set("zv_admin_token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }

    return NextResponse.json(
      { error: "Invalid Admin ID / Mobile or PIN." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
