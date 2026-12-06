"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, adminPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to verify credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBFBF9] px-4">
      <div className="w-full max-w-sm overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] shadow-sm">
        <div className="border-b border-[#E7E5E0] bg-[#143628] px-6 py-5 text-[#FBFBF9]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#F59E0B]" />
            <div>
              <h1 className="font-display text-base font-semibold">
                Zatpat Ops Portal
              </h1>
              <p className="text-[11px] text-[#FBFBF9]/75">
                Purchase, Packaging &amp; Delivery Team Access
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#141815]">
              Admin ID
            </label>
            <input
              type="text"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="Enter Admin ID"
              className="w-full rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2.5 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#141815]">
              Security PIN
            </label>
            <input
              type="password"
              required
              value={adminPin}
              onChange={(e) => setAdminPin(e.target.value)}
              placeholder="••••"
              className="font-tabular w-full rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2.5 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="transition-editorial flex w-full items-center justify-center gap-2 rounded-lg bg-[#143628] py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e] disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{loading ? "Verifying..." : "Sign in to Ops"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <p className="text-center text-[11px] text-[#5C635E]">
            Default local credentials: <code className="font-tabular">admin</code> /{" "}
            <code className="font-tabular">2026</code>
          </p>
        </form>
      </div>
    </div>
  );
}
