import { NextRequest, NextResponse } from "next/server";
import { resolveLiveAdminSession } from "@/lib/adminAuth";
import { createStaff, listStaff } from "@/lib/staffStore";
import { AdminModule, StaffRolePreset } from "@/types";

export async function GET(req: NextRequest) {
  const { session, revoked } = resolveLiveAdminSession(req);
  if (!session) {
    return NextResponse.json(
      { error: revoked ? "Access Revoked by Admin" : "Unauthorized" },
      { status: 401 }
    );
  }
  if (session.accountType !== "OWNER") {
    return NextResponse.json(
      { error: "Forbidden: Super Admin access required." },
      { status: 403 }
    );
  }
  return NextResponse.json({ staff: listStaff() });
}

export async function POST(req: NextRequest) {
  const { session, revoked } = resolveLiveAdminSession(req);
  if (!session) {
    return NextResponse.json(
      { error: revoked ? "Access Revoked by Admin" : "Unauthorized" },
      { status: 401 }
    );
  }
  if (session.accountType !== "OWNER") {
    return NextResponse.json(
      { error: "Forbidden: Super Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const mobile = String(body?.mobile ?? "").replace(/\D/g, "");
    const role = (body?.role ?? "Custom") as StaffRolePreset;
    const pin = String(body?.pin ?? "").trim();
    const allowedModules = Array.isArray(body?.allowedModules)
      ? (body.allowedModules as AdminModule[])
      : [];

    if (!name || !/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: "Valid staff name and 10-digit mobile number are required." },
        { status: 400 }
      );
    }
    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json(
        { error: "PIN must be 4 to 6 digits." },
        { status: 400 }
      );
    }
    if (allowedModules.length === 0) {
      return NextResponse.json(
        { error: "Select at least one module permission." },
        { status: 400 }
      );
    }

    const created = createStaff({
      name,
      mobile,
      role,
      pin,
      allowedModules,
    });
    return NextResponse.json({ ok: true, staff: created });
  } catch {
    return NextResponse.json(
      { error: "Could not grant staff access." },
      { status: 500 }
    );
  }
}
