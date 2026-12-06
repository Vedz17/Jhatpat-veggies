import { NextRequest, NextResponse } from "next/server";
import { resolveLiveAdminSession } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  const { session, revoked } = resolveLiveAdminSession(req);
  if (!session) {
    const res = NextResponse.json(
      {
        error: revoked ? "Access Revoked by Admin" : "Unauthorized",
        code: revoked ? "ACCESS_REVOKED" : "UNAUTHORIZED",
      },
      { status: 401 }
    );
    if (revoked) {
      res.cookies.set("zv_admin_token", "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    return res;
  }

  return NextResponse.json({ session });
}
