"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, Lock, ShieldCheck } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const revokedBanner = searchParams.get("reason") === "revoked";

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
                Zatpat Ops Command
              </h1>
              <p className="text-[11px] text-[#FBFBF9]/75">
                Owner &amp; Authorized Staff Access
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {revokedBanner && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <div>
                <strong className="font-semibold">
                  Access Revoked by Admin
                </strong>
                <p className="text-[11px] text-red-700 mt-0.5">
                  Your staff session was terminated. Contact the Store Owner to
                  restore access.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#141815]">
              Owner ID or Registered Staff Mobile
            </label>
            <input
              type="text"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="e.g. admin or 9820112233"
              className="w-full rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2.5 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#141815]">
              Assigned PIN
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

          <div className="rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] p-2.5 text-[11px] text-[#5C635E] space-y-1">
            <div>
              Owner: <code className="font-tabular text-[#141815]">admin</code>{" "}
              / PIN <code className="font-tabular text-[#141815]">2026</code>
            </div>
            <div>
              Sample Staff:{" "}
              <code className="font-tabular text-[#141815]">9820112233</code> /
              PIN <code className="font-tabular text-[#141815]">4455</code>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FBFBF9] text-xs text-[#5C635E]">
          Loading Ops Login...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
