import { AdminModule, StaffAccess, StaffRolePreset } from "@/types";

export const ROLE_PRESET_MODULES: Record<StaffRolePreset, AdminModule[]> = {
  "Purchase Manager": ["PURCHASE", "RATES_STOCK"],
  "Packaging Lead": ["PACKAGING"],
  "Delivery Rider": ["DELIVERY"],
  "Operations Analyst": ["ANALYTICS", "PURCHASE"],
  Custom: ["PURCHASE"],
};

const INITIAL_STAFF: StaffAccess[] = [
  {
    id: "staff-1",
    name: "Ramesh Patil",
    mobile: "9820112233",
    role: "Purchase Manager",
    pin: "4455",
    allowedModules: ["PURCHASE", "RATES_STOCK"],
    status: "ACTIVE",
    tokenVersion: 1,
    createdAt: "01 Dec 2026",
    lastActiveAt: "Today, 5:40 AM",
  },
  {
    id: "staff-2",
    name: "Suresh Kale",
    mobile: "9819445566",
    role: "Delivery Rider",
    pin: "7788",
    allowedModules: ["DELIVERY"],
    status: "ACTIVE",
    tokenVersion: 1,
    createdAt: "03 Dec 2026",
    lastActiveAt: "Today, 8:15 AM",
  },
];

const globalForStaff = globalThis as unknown as {
  __zatpatStaffRegistry?: StaffAccess[];
};

function getRegistry(): StaffAccess[] {
  if (!globalForStaff.__zatpatStaffRegistry) {
    globalForStaff.__zatpatStaffRegistry = INITIAL_STAFF.map((s) => ({ ...s }));
  }
  return globalForStaff.__zatpatStaffRegistry;
}

export function listStaff(): StaffAccess[] {
  return getRegistry().map((s) => ({ ...s }));
}

export function findStaffByMobile(mobile: string): StaffAccess | undefined {
  const cleaned = mobile.replace(/\D/g, "");
  return getRegistry().find((s) => s.mobile === cleaned);
}

export function findStaffById(id: string): StaffAccess | undefined {
  return getRegistry().find((s) => s.id === id);
}

export function createStaff(input: {
  name: string;
  mobile: string;
  role: StaffRolePreset;
  pin: string;
  allowedModules: AdminModule[];
}): StaffAccess {
  const reg = getRegistry();
  const cleanedMobile = input.mobile.replace(/\D/g, "");
  const existingIdx = reg.findIndex((s) => s.mobile === cleanedMobile);

  const record: StaffAccess = {
    id: existingIdx >= 0 ? reg[existingIdx].id : `staff-${Date.now()}`,
    name: input.name.trim(),
    mobile: cleanedMobile,
    role: input.role,
    pin: input.pin.trim(),
    allowedModules: input.allowedModules,
    status: "ACTIVE",
    tokenVersion: existingIdx >= 0 ? reg[existingIdx].tokenVersion + 1 : 1,
    createdAt:
      existingIdx >= 0
        ? reg[existingIdx].createdAt
        : new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
    lastActiveAt: "Just granted",
  };

  if (existingIdx >= 0) {
    reg[existingIdx] = record;
  } else {
    reg.unshift(record);
  }
  return { ...record };
}

export function updateStaff(
  id: string,
  patch: Partial<
    Pick<
      StaffAccess,
      "status" | "pin" | "allowedModules" | "role" | "lastActiveAt"
    >
  > & { bumpTokenVersion?: boolean }
): StaffAccess | null {
  const reg = getRegistry();
  const idx = reg.findIndex((s) => s.id === id);
  if (idx < 0) return null;

  const current = reg[idx];
  const updated: StaffAccess = {
    ...current,
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.pin !== undefined ? { pin: patch.pin } : {}),
    ...(patch.allowedModules !== undefined
      ? { allowedModules: patch.allowedModules }
      : {}),
    ...(patch.role !== undefined ? { role: patch.role } : {}),
    ...(patch.lastActiveAt !== undefined
      ? { lastActiveAt: patch.lastActiveAt }
      : {}),
    tokenVersion: patch.bumpTokenVersion
      ? current.tokenVersion + 1
      : current.tokenVersion,
  };
  reg[idx] = updated;
  return { ...updated };
}

export function deleteStaff(id: string): boolean {
  const reg = getRegistry();
  const idx = reg.findIndex((s) => s.id === id);
  if (idx < 0) return false;
  reg.splice(idx, 1);
  return true;
}
