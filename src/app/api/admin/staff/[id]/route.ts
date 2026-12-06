import { NextRequest, NextResponse } from "next/server";
import { resolveLiveAdminSession } from "@/lib/adminAuth";
import { deleteStaff, updateStaff } from "@/lib/staffStore";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const body = await req.json();
  const action = String(body?.action ?? "");

  if (action === "REVOKE") {
    const updated = updateStaff(id, {
      status: "REVOKED",
      bumpTokenVersion: true,
    });
    if (!updated) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, staff: updated });
  }

  if (action === "RESTORE") {
    const updated = updateStaff(id, {
      status: "ACTIVE",
      bumpTokenVersion: true,
    });
    if (!updated) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, staff: updated });
  }

  if (action === "RESET_PIN") {
    const newPin = String(body?.pin ?? "").trim();
    if (!/^\d{4,6}$/.test(newPin)) {
      return NextResponse.json(
        { error: "PIN must be 4 to 6 digits." },
        { status: 400 }
      );
    }
    const updated = updateStaff(id, {
      pin: newPin,
      bumpTokenVersion: true,
    });
    if (!updated) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, staff: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const ok = deleteStaff(id);
  if (!ok) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
