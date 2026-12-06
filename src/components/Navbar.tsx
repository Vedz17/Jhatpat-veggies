"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  CalendarDays,
  ChevronDown,
  LogOut,
  MapPin,
  PackageCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { SERVICEABLE_LOCALITIES } from "@/data/seed";
import { cn, formatINR } from "@/lib/utils";
import { AuthModal } from "./AuthModal";

function formatIndianPhone(phone: string) {
  if (phone.length !== 10) return `+91 ${phone}`;
  return `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
}

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    setIsAuthModalOpen,
    logout,
    completedOrdersCount,
    cartCount,
    cartSubtotal,
    selectedLocalityId,
    setSelectedLocalityId,
    savedAddress,
    setIsCartOpen,
    setIsOrdersOpen,
    orders,
  } = useStore();

  const [localityMenuOpen, setLocalityMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const currentLocality =
    SERVICEABLE_LOCALITIES.find((l) => l.id === selectedLocalityId) ??
    SERVICEABLE_LOCALITIES[0];

  const activeOrdersCount = orders.filter(
    (o) => o.opsStatus !== "DELIVERED" && o.opsStatus !== "CANCELLED"
  ).length;

  const isRepeatVip = completedOrdersCount >= 3;

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-[#E7E5E0] bg-[#FBFBF9]/90 backdrop-blur-md no-print">
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
          {/* Left: Wordmark + Locality Pill */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#143628] text-[#FBFBF9] font-display text-xs font-semibold tracking-tight">
                ZV
              </span>
              <span className="font-display text-[14px] sm:text-[17px] font-semibold tracking-[-0.02em] text-[#141815] whitespace-nowrap">
                Zatpat Veggies
              </span>
            </Link>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setLocalityMenuOpen((v) => !v)}
                className="transition-editorial inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-[#FFFFFF] px-3 py-1 text-xs text-[#5C635E] hover:border-[#C7C4BC] hover:text-[#141815]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2D6A4F]" />
                <span className="truncate max-w-[170px]">
                  <strong className="font-medium text-[#141815]">
                    {currentLocality.name}, {currentLocality.city}
                  </strong>
                </span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {localityMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setLocalityMenuOpen(false)}
                  />
                  <div className="absolute left-0 top-full z-50 mt-1.5 w-60 rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-1.5 shadow-md">
                    <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
                      Serviceable Localities
                    </div>
                    {SERVICEABLE_LOCALITIES.map((loc) => {
                      const selected = loc.id === selectedLocalityId;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            setSelectedLocalityId(loc.id);
                            setLocalityMenuOpen(false);
                          }}
                          className={cn(
                            "transition-editorial flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs",
                            selected
                              ? "bg-[#F3F2EE] font-medium text-[#143628]"
                              : "text-[#141815] hover:bg-[#FBFBF9]"
                          )}
                        >
                          <span>
                            {loc.name}, {loc.city}
                          </span>
                          {selected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#143628]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Center: Clean Customer Route Switcher (Daily Store | Weekly Planner) */}
          <nav className="hidden md:flex items-center rounded-full border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
            <Link
              href="/"
              className={cn(
                "transition-editorial rounded-full px-4 py-1 text-xs font-medium",
                pathname === "/"
                  ? "bg-[#FFFFFF] text-[#141815] border border-[#E7E5E0]"
                  : "text-[#5C635E] hover:text-[#141815]"
              )}
            >
              Daily Store
            </Link>
            <Link
              href="/planner"
              className={cn(
                "transition-editorial inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-medium",
                pathname === "/planner"
                  ? "bg-[#FFFFFF] text-[#141815] border border-[#E7E5E0]"
                  : "text-[#5C635E] hover:text-[#141815]"
              )}
            >
              <CalendarDays className="h-3 w-3 text-[#143628]" />
              Weekly Planner
            </Link>
          </nav>

          {/* Right: Mobile Planner link, Orders, Login/Profile & Cart Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/planner"
              className="transition-editorial md:hidden inline-flex h-9 items-center gap-1 rounded-md border border-[#E7E5E0] bg-[#FFFFFF] px-2 text-xs font-medium text-[#141815]"
              title="Weekly Planner"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#143628]" />
            </Link>

            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              title="My Orders"
              className="transition-editorial relative inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E7E5E0] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#141815] hover:border-[#C7C4BC]"
            >
              <PackageCheck className="h-4 w-4 text-[#5C635E]" />
              <span className="hidden lg:inline">Orders</span>
              {activeOrdersCount > 0 && (
                <span className="font-tabular inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F3F2EE] px-1 text-[10px] font-medium text-[#141815]">
                  {activeOrdersCount}
                </span>
              )}
            </button>

            {/* Login / Active User Profile Pill */}
            {!user ? (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="transition-editorial inline-flex h-9 items-center gap-1.5 rounded-md border border-[#143628]/25 bg-[#FFFFFF] px-2.5 sm:px-3 text-xs font-medium text-[#143628] hover:border-[#143628] hover:bg-emerald-50/40"
              >
                <User className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  className="transition-editorial inline-flex h-9 items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 text-xs font-medium text-[#143628] hover:bg-emerald-50"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="hidden sm:inline truncate max-w-[90px] font-semibold">
                    {user.name}
                  </span>
                  <span className="font-tabular hidden xl:inline text-[#5C635E]">
                    {formatIndianPhone(user.phone)}
                  </span>
                  <span
                    className={cn(
                      "hidden md:inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      isRepeatVip
                        ? "bg-[#F59E0B]/20 text-amber-900"
                        : "bg-white text-[#143628] border border-emerald-200"
                    )}
                  >
                    <Award className="h-2.5 w-2.5" />
                    {isRepeatVip
                      ? `Repeat VIP • ${completedOrdersCount} Orders`
                      : "Member"}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>

                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAccountMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-1.5 shadow-lg">
                      <div className="border-b border-[#E7E5E0] px-3 py-2.5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#141815]">
                            {user.name}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200">
                            {isRepeatVip ? "Repeat VIP" : "Member"}
                          </span>
                        </div>
                        <div className="font-tabular text-[11px] text-[#5C635E]">
                          {formatIndianPhone(user.phone)}
                        </div>
                        <div className="flex items-start gap-1 pt-1 text-[11px] text-[#5C635E]">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0 text-[#2D6A4F]" />
                          <span className="line-clamp-2">
                            {savedAddress.societyName}, Flat{" "}
                            {savedAddress.flatNumber} ({currentLocality.name})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setIsOrdersOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-[#141815] hover:bg-[#F3F2EE]"
                      >
                        <PackageCheck className="h-3.5 w-3.5 text-[#5C635E]" />
                        <span>My Orders &amp; Reorder</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tactile Cart Pill */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="transition-editorial inline-flex h-9 items-center gap-1.5 sm:gap-2 rounded-md bg-[#143628] px-2.5 sm:px-3.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0f291e]"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span className="font-tabular">{cartCount}</span>
              <span className="h-3 w-px bg-white/25" />
              <span className="font-tabular font-semibold">
                {formatINR(cartSubtotal)}
              </span>
            </button>
          </div>
        </div>
      </header>

      <AuthModal />
    </>
  );
}
