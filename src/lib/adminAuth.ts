import crypto from "crypto";
import { NextRequest } from "next/server";
import { AdminModule } from "@/types";
import { findStaffById } from "./staffStore";

const ADMIN_SECRET =
  process.env.AUTH_SECRET || "zatpat-veggies-dev-secret-change-in-prod";

export interface AdminSessionPayload {
  role: "OPS_ADMIN";
  accountType: "OWNER" | "STAFF";
  name: string;
  roleLabel: string;
  staffId?: string;
  tokenVersion?: number;
  allowedModules: AdminModule[];
  iat: number;
}

export function signAdminSession(payload: AdminSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyAdminSessionCookie(
  token: string | undefined
): AdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(data)
    .digest("base64url");
  if (sig !== expectedSig) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (decoded.role !== "OPS_ADMIN") return null;
    return decoded;
  } catch {
    return null;
  }
}

export function resolveLiveAdminSession(req: NextRequest): {
  session: AdminSessionPayload | null;
  revoked: boolean;
} {
  const token = req.cookies.get("zv_admin_token")?.value;
  const decoded = verifyAdminSessionCookie(token);
  if (!decoded) return { session: null, revoked: false };

  if (decoded.accountType === "OWNER") {
    return {
      session: {
        ...decoded,
        allowedModules: [
          "PURCHASE",
          "PACKAGING",
          "DELIVERY",
          "ANALYTICS",
          "RATES_STOCK",
          "ACCESS_CONTROL",
        ],
      },
      revoked: false,
    };
  }

  // Staff member: verify live status & tokenVersion in StaffAccess registry
  if (!decoded.staffId) return { session: null, revoked: true };
  const staff = findStaffById(decoded.staffId);
  if (
    !staff ||
    staff.status === "REVOKED" ||
    staff.tokenVersion !== decoded.tokenVersion
  ) {
    return { session: null, revoked: true };
  }

  return {
    session: {
      ...decoded,
      name: staff.name,
      roleLabel: staff.role,
      allowedModules: staff.allowedModules,
    },
    revoked: false,
  };
}
