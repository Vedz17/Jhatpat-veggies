"use client";

import React, { useEffect, useState } from "react";
import {
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { AdminModule, StaffAccess, StaffRolePreset } from "@/types";
import { cn } from "@/lib/utils";

const ALL_MODULES: { id: AdminModule; label: string }[] = [
  { id: "PURCHASE", label: "Purchase & Mandi Sheet" },
  { id: "PACKAGING", label: "Packaging Queue" },
  { id: "DELIVERY", label: "Delivery Manifest" },
  { id: "ANALYTICS", label: "Executive Analytics" },
  { id: "RATES_STOCK", label: "Morning Price & Stock" },
];

const ROLE_PRESETS: Record<StaffRolePreset, AdminModule[]> = {
  "Purchase Manager": ["PURCHASE", "RATES_STOCK"],
  "Packaging Lead": ["PACKAGING"],
  "Delivery Rider": ["DELIVERY"],
  "Operations Analyst": ["ANALYTICS", "PURCHASE"],
  Custom: ["PURCHASE"],
};

export function AccessControlTab() {
  const [staffList, setStaffList] = useState<StaffAccess[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Grant Form State
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState<StaffRolePreset>("Purchase Manager");
  const [pin, setPin] = useState("4455");
  const [allowedModules, setAllowedModules] = useState<AdminModule[]>(
    ROLE_PRESETS["Purchase Manager"]
  );
  const [submitting, setSubmitting] = useState(false);

  const fetchStaff = async () => {
    try {
      const res = await fetch("/api/admin/staff", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setStaffList(data.staff ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/staff", { cache: "no-store" })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (active && ok) setStaffList(d.staff ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleRoleChange = (nextRole: StaffRolePreset) => {
    setRole(nextRole);
    setAllowedModules(ROLE_PRESETS[nextRole]);
  };

  const toggleModule = (mod: AdminModule) => {
    setRole("Custom");
    setAllowedModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const generatePin = () => {
    setPin(String(Math.floor(1000 + Math.random() * 9000)));
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mobile, role, pin, allowedModules }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not grant access.");
        return;
      }
      setName("");
      setMobile("");
      generatePin();
      flashNotice(`Access granted to ${data.staff.name}`);
      await fetchStaff();
    } catch {
      setError("Network error while granting access.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePatch = async (
    id: string,
    action: "REVOKE" | "RESTORE" | "RESET_PIN",
    newPin?: string
  ) => {
    const res = await fetch(`/api/admin/staff/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, pin: newPin }),
    });
    if (res.ok) {
      flashNotice(
        action === "REVOKE"
          ? "Staff access revoked immediately"
          : action === "RESTORE"
          ? "Staff access restored"
          : `PIN reset to ${newPin}`
      );
      await fetchStaff();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/staff/${id}`, { method: "DELETE" });
    if (res.ok) {
      flashNotice("Staff record deleted");
      await fetchStaff();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Grant New Access Form */}
      <div className="lg:col-span-4">
        <form
          onSubmit={handleGrant}
          className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#E7E5E0] pb-3">
            <UserPlus className="h-4 w-4 text-[#143628]" />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#141815]">
                Grant Staff Access
              </h2>
              <p className="text-[11px] text-[#5C635E]">
                Staff sign in at /admin/login with Mobile + PIN
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-[#141815]">
              Staff Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mahesh Shinde"
              className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#141815]">
                10-Digit Mobile
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={mobile}
                onChange={(e) =>
                  setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="9820012345"
                className="font-tabular w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#141815]">
                4-Digit PIN
              </label>
              <div className="flex gap-1">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="font-tabular w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={generatePin}
                  title="Auto-generate PIN"
                  className="rounded-md border border-[#E7E5E0] bg-[#F3F2EE] px-2 text-[#5C635E] hover:text-[#141815]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-[#141815]">
              Role Preset
            </label>
            <select
              value={role}
              onChange={(e) =>
                handleRoleChange(e.target.value as StaffRolePreset)
              }
              className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
            >
              {(Object.keys(ROLE_PRESETS) as StaffRolePreset[]).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#141815]">
              Granular Module Permissions
            </label>
            <div className="space-y-1.5 rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] p-3">
              {ALL_MODULES.map((mod) => {
                const checked = allowedModules.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className="flex items-center gap-2 text-xs text-[#141815] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModule(mod.id)}
                      className="h-3.5 w-3.5 accent-[#143628]"
                    />
                    <span>{mod.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="transition-editorial w-full rounded-md bg-[#143628] py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e] disabled:opacity-50"
          >
            {submitting ? "Granting..." : "Grant Access"}
          </button>
        </form>
      </div>

      {/* Right: Live Staff Access Table */}
      <div className="lg:col-span-8 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#141815]">
              Staff Access Registry ({staffList.length})
            </h2>
            <p className="text-[11px] text-[#5C635E]">
              Revoking access terminates active staff sessions on their next
              request.
            </p>
          </div>
          {notice && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800">
              {notice}
            </span>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-[#E7E5E0] bg-[#F3F2EE] text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role &amp; PIN</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E0]">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[#5C635E]"
                  >
                    Loading staff registry...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[#5C635E]"
                  >
                    No staff members added yet.
                  </td>
                </tr>
              ) : (
                staffList.map((staff) => {
                  const isActive = staff.status === "ACTIVE";
                  return (
                    <tr key={staff.id} className="hover:bg-[#FBFBF9]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#141815]">
                          {staff.name}
                        </div>
                        <div className="font-tabular text-[11px] text-[#5C635E]">
                          +91 {staff.mobile}
                        </div>
                        <div className="text-[10px] text-[#5C635E]">
                          Last active: {staff.lastActiveAt}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#141815]">
                          {staff.role}
                        </div>
                        <div className="font-tabular text-[11px] text-[#5C635E]">
                          PIN: {staff.pin}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {staff.allowedModules.map((m) => (
                            <span
                              key={m}
                              className="rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-medium text-[#141815]"
                            >
                              {m.replace("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            isActive
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border border-red-200 bg-red-50 text-red-700"
                          )}
                        >
                          {isActive ? (
                            <ShieldCheck className="h-3 w-3" />
                          ) : (
                            <ShieldAlert className="h-3 w-3" />
                          )}
                          {staff.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isActive ? (
                            <button
                              type="button"
                              onClick={() => handlePatch(staff.id, "REVOKE")}
                              className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                            >
                              Revoke Access
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePatch(staff.id, "RESTORE")}
                              className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              Restore Access
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handlePatch(
                                staff.id,
                                "RESET_PIN",
                                String(Math.floor(1000 + Math.random() * 9000))
                              )
                            }
                            title="Reset PIN"
                            className="rounded border border-[#E7E5E0] bg-[#FFFFFF] p-1.5 text-[#5C635E] hover:text-[#141815]"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(staff.id)}
                            title="Delete staff"
                            className="rounded border border-[#E7E5E0] bg-[#FFFFFF] p-1.5 text-[#5C635E] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
