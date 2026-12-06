"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { DAYS_OF_WEEK, SERVICEABLE_LOCALITIES } from "@/data/seed";
import { buildWhatsAppOrderUrl } from "@/config/constants";
import {
  DayOfWeek,
  DeliverySlot,
  Order,
  PackWeight,
  ProductCategory,
} from "@/types";
import { cn, formatINR, formatWeight } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { OrdersDrawer } from "@/components/OrdersDrawer";

type PickerCategory = "ALL" | ProductCategory;

export default function WeeklyPlannerPage() {
  const {
    user,
    setIsAuthModalOpen,
    products,
    weeklyPlan,
    addPlannerItem,
    updatePlannerItemQty,
    removePlannerItem,
    autoFillBalancedWeek,
    copyMondayToAll,
    clearPlanner,
    selectedLocalityId,
    savedAddress,
    setSavedAddress,
    activateWeeklySubscription,
    subscriptionActive,
  } = useStore();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>("MON");
  const [viewMode, setViewMode] = useState<"DAY" | "WEEK">("DAY");
  const [activePicker, setActivePicker] = useState<{
    day: DayOfWeek;
    slot: DeliverySlot;
  } | null>(null);
  const [pickerWeight, setPickerWeight] = useState<PackWeight>(0.5);
  const [pickerCategory, setPickerCategory] = useState<PickerCategory>("ALL");
  const [activatedOrder, setActivatedOrder] = useState<Order | null>(null);

  const locality =
    SERVICEABLE_LOCALITIES.find((l) => l.id === selectedLocalityId) ??
    SERVICEABLE_LOCALITIES[0];

  const activeSocietyName = locality.societies.some(
    (s) => s.name === savedAddress.societyName
  )
    ? savedAddress.societyName
    : (locality.societies[0]?.name ?? "");

  const daySummaries = useMemo(() => {
    const map = {} as Record<DayOfWeek, { count: number; total: number }>;
    DAYS_OF_WEEK.forEach(({ key }) => {
      let count = 0;
      let total = 0;
      (["MORNING", "EVENING"] as DeliverySlot[]).forEach((slot) => {
        weeklyPlan[key][slot].forEach((item) => {
          const prod = products.find((p) => p.id === item.productId);
          if (!prod) return;
          const unitPrice =
            item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
          count += item.quantity;
          total += unitPrice * item.quantity;
        });
      });
      map[key] = { count, total };
    });
    return map;
  }, [weeklyPlan, products]);

  const stats = useMemo(() => {
    let totalWeightKg = 0;
    let totalPacks = 0;
    let scheduledSlots = 0;
    let subtotal = 0;

    DAYS_OF_WEEK.forEach(({ key }) => {
      (["MORNING", "EVENING"] as DeliverySlot[]).forEach((slot) => {
        if (weeklyPlan[key][slot].length > 0) scheduledSlots += 1;
        weeklyPlan[key][slot].forEach((item) => {
          const prod = products.find((p) => p.id === item.productId);
          if (!prod) return;
          const unitPrice =
            item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
          totalWeightKg += item.weightKg * item.quantity;
          totalPacks += item.quantity;
          subtotal += unitPrice * item.quantity;
        });
      });
    });

    const discountEligible = subtotal > 500;
    const discountAmount = discountEligible ? Math.round(subtotal * 0.15) : 0;
    const total = subtotal - discountAmount;
    const progressPct = Math.min(100, Math.round((subtotal / 500) * 100));

    return {
      totalWeightKg,
      totalPacks,
      scheduledSlots,
      subtotal,
      discountEligible,
      discountAmount,
      total,
      progressPct,
    };
  }, [weeklyPlan, products]);

  const filteredPickerProducts = useMemo(() => {
    if (pickerCategory === "ALL") return products;
    return products.filter((p) => p.category === pickerCategory);
  }, [products, pickerCategory]);

  const handleSubscribe = () => {
    if (stats.totalPacks === 0) return;
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    const order = activateWeeklySubscription(
      locality.id,
      activeSocietyName || locality.societies[0].name,
      savedAddress.flatNumber || "A-101"
    );
    if (order) {
      setActivatedOrder(order);
      window.open(
        buildWhatsAppOrderUrl(order, "Weekly Subscription"),
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const renderSlotCard = (day: DayOfWeek, slot: DeliverySlot) => {
    const isMorning = slot === "MORNING";
    const items = weeklyPlan[day][slot];

    return (
      <div
        key={`${day}-${slot}`}
        className="flex flex-col justify-between rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4 sm:p-5 shadow-2xs"
      >
        <div>
          {/* Slot Header */}
          <div className="flex items-center justify-between border-b border-[#E7E5E0] pb-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg border",
                  isMorning
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-emerald-200 bg-emerald-50 text-[#143628]"
                )}
              >
                {isMorning ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-[#141815]">
                  {isMorning ? "Morning Delivery" : "Evening Delivery"}
                </h3>
                <p className="text-[11px] text-[#5C635E]">
                  {isMorning ? "7:00 – 9:00 AM" : "6:00 – 8:00 PM"}
                </p>
              </div>
            </div>

            <span className="font-tabular rounded-full bg-[#F3F2EE] px-2.5 py-0.5 text-[11px] font-medium text-[#5C635E]">
              {items.reduce((s, i) => s + i.quantity, 0)} packs
            </span>
          </div>

          {/* Slot Items */}
          <div className="space-y-2.5">
            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E7E5E0] bg-[#FBFBF9] py-6 text-center text-xs text-[#5C635E]">
                No vegetables scheduled for this slot yet.
              </div>
            ) : (
              items.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                const unitPrice =
                  item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;

                return (
                  <div
                    key={`${item.productId}-${item.weightKg}`}
                    className="flex items-center gap-3 rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] p-2.5"
                  >
                    <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-md border border-[#E7E5E0] bg-[#F5F4F0]">
                      <Image
                        src={prod.imageUrl}
                        alt={prod.imageAlt}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[#141815]">
                            {prod.name}
                          </div>
                          <div className="truncate text-[11px] font-medium text-[#143628]">
                            {prod.marathiName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removePlannerItem(
                              day,
                              slot,
                              item.productId,
                              item.weightKg
                            )
                          }
                          className="rounded p-1 text-[#5C635E] hover:bg-red-50 hover:text-red-600 transition-editorial"
                          aria-label={`Remove ${prod.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-tabular rounded bg-[#FFFFFF] border border-[#E7E5E0] px-1.5 py-0.5 text-[10px] font-medium text-[#5C635E]">
                          {formatWeight(item.weightKg)} · {formatINR(unitPrice)}
                        </span>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex h-6 items-center rounded border border-[#E7E5E0] bg-[#FFFFFF]">
                            <button
                              type="button"
                              onClick={() =>
                                updatePlannerItemQty(
                                  day,
                                  slot,
                                  item.productId,
                                  item.weightKg,
                                  -1
                                )
                              }
                              className="flex h-full w-6 items-center justify-center text-[#5C635E] hover:text-[#141815]"
                              aria-label="Decrease"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="font-tabular min-w-[18px] text-center text-[11px] font-semibold text-[#141815]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePlannerItemQty(
                                  day,
                                  slot,
                                  item.productId,
                                  item.weightKg,
                                  1
                                )
                              }
                              className="flex h-full w-6 items-center justify-center text-[#5C635E] hover:text-[#141815]"
                              aria-label="Increase"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="font-tabular text-xs font-semibold text-[#141815]">
                            {formatINR(unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActivePicker({ day, slot })}
          className="transition-editorial mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#C7C4BC] bg-[#FBFBF9] py-2.5 text-xs font-medium text-[#143628] hover:border-[#143628] hover:bg-emerald-50/40"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Vegetable</span>
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF9]">
      <Navbar />

      {/* Top Action & Savings Header */}
      <section className="border-b border-[#143628] bg-[#143628] text-[#FBFBF9]">
        <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Left: Editorial Title + Quick-Fill Pills */}
            <div className="lg:col-span-7 space-y-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FBFBF9]/75 hover:text-[#FFFFFF]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Daily Store
              </Link>

              <div className="flex items-center gap-2.5">
                <CalendarDays className="h-5 w-5 text-[#F59E0B]" />
                <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.02em]">
                  7-Day Meal-Prep Studio
                </h1>
              </div>

              <p className="text-xs sm:text-sm text-[#FBFBF9]/80 max-w-xl">
                Plan your Morning &amp; Evening fresh-cut deliveries across the
                week. Unlock an automatic{" "}
                <strong className="text-[#F59E0B]">
                  15% Weekly Subscription Discount
                </strong>{" "}
                above ₹500.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={autoFillBalancedWeek}
                  className="transition-editorial inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3.5 py-1.5 text-xs font-semibold text-[#141815] hover:bg-amber-400"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Auto-Fill Balanced Week</span>
                </button>

                <button
                  type="button"
                  onClick={copyMondayToAll}
                  className="transition-editorial inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#FBFBF9] hover:bg-white/20"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Monday to All 7 Days</span>
                </button>

                <button
                  type="button"
                  onClick={clearPlanner}
                  className="transition-editorial inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FBFBF9]/80 hover:bg-white/10 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Week</span>
                </button>
              </div>
            </div>

            {/* Right: Live Weekly Savings Progress Bar */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                    Weekly Subscription Savings
                  </span>
                  <span className="font-tabular font-semibold text-[#F59E0B]">
                    {formatINR(stats.subtotal)} / ₹500
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="transition-editorial h-full rounded-full bg-[#F59E0B]"
                    style={{ width: `${stats.progressPct}%` }}
                  />
                </div>

                {stats.discountEligible ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-300 font-medium">
                      15% Weekly Discount Unlocked!
                    </span>
                    <span className="font-tabular rounded-full bg-[#C2410C] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Saving {formatINR(stats.discountAmount)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#FBFBF9]/85">
                    Add{" "}
                    <strong className="font-tabular text-[#F59E0B]">
                      {formatINR(Math.max(1, 501 - stats.subtotal))}
                    </strong>{" "}
                    more to unlock{" "}
                    <strong className="text-white">15% OFF</strong> your weekly
                    plan.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 7-Day Selector + View Toggle */}
      <div className="border-b border-[#E7E5E0] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {DAYS_OF_WEEK.map(({ key, short }) => {
              const summary = daySummaries[key];
              const active = viewMode === "DAY" && selectedDay === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedDay(key);
                    setViewMode("DAY");
                  }}
                  className={cn(
                    "transition-editorial shrink-0 flex items-center gap-2 rounded-lg border px-3 py-2 text-left",
                    active
                      ? "border-[#143628] bg-[#143628] text-[#FFFFFF]"
                      : "border-[#E7E5E0] bg-[#FBFBF9] text-[#141815] hover:border-[#C7C4BC]"
                  )}
                >
                  <span className="font-display text-xs font-semibold">
                    {short}
                  </span>
                  <span
                    className={cn(
                      "font-tabular rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                      active
                        ? "bg-white/15 text-[#F59E0B]"
                        : "bg-[#F3F2EE] text-[#5C635E]"
                    )}
                  >
                    {summary.count}
                  </span>
                  <span
                    className={cn(
                      "font-tabular text-[11px]",
                      active ? "text-[#FBFBF9]/85" : "text-[#5C635E]"
                    )}
                  >
                    {formatINR(summary.total)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex self-start sm:self-auto rounded-lg border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("DAY")}
              className={cn(
                "transition-editorial rounded-md px-3 py-1.5 text-xs font-medium",
                viewMode === "DAY"
                  ? "bg-[#FFFFFF] text-[#141815] shadow-2xs"
                  : "text-[#5C635E]"
              )}
            >
              Day View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("WEEK")}
              className={cn(
                "transition-editorial rounded-md px-3 py-1.5 text-xs font-medium",
                viewMode === "WEEK"
                  ? "bg-[#FFFFFF] text-[#141815] shadow-2xs"
                  : "text-[#5C635E]"
              )}
            >
              Full Week Summary
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Area */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-48 sm:pb-32">
        {viewMode === "DAY" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#141815]">
                {DAYS_OF_WEEK.find((d) => d.key === selectedDay)?.label}{" "}
                Schedule
              </h2>
              <span className="font-tabular text-xs font-medium text-[#5C635E]">
                Day Total:{" "}
                <strong className="text-[#141815]">
                  {formatINR(daySummaries[selectedDay].total)}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {renderSlotCard(selectedDay, "MORNING")}
              {renderSlotCard(selectedDay, "EVENING")}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {DAYS_OF_WEEK.map(({ key, label }) => (
              <div key={key} className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E7E5E0] pb-2">
                  <h2 className="font-display text-base font-semibold text-[#141815]">
                    {label}
                  </h2>
                  <span className="font-tabular text-xs font-medium text-[#5C635E]">
                    {daySummaries[key].count} packs •{" "}
                    <strong className="text-[#141815]">
                      {formatINR(daySummaries[key].total)}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {renderSlotCard(key, "MORNING")}
                  {renderSlotCard(key, "EVENING")}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Quick-Pick Vegetable Modal with Category Filters */}
      {activePicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setActivePicker(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E7E5E0] bg-[#143628] px-5 py-4 text-[#FBFBF9]">
              <div>
                <h3 className="font-display text-sm font-semibold">
                  Add to {activePicker.day} •{" "}
                  {activePicker.slot === "MORNING"
                    ? "Morning (7–9 AM)"
                    : "Evening (6–8 PM)"}
                </h3>
                <p className="text-[11px] text-[#FBFBF9]/75">
                  Choose pack weight &amp; tap any vegetable
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePicker(null)}
                className="rounded p-1 text-[#FBFBF9]/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E0] bg-[#FBFBF9] px-5 py-2.5">
              <div className="flex items-center gap-1 rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "CHOPPED_SORTED", label: "Chopped & Sorted" },
                    { id: "READY_TO_COOK", label: "Ready to Cook" },
                  ] as { id: PickerCategory; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPickerCategory(cat.id)}
                    className={cn(
                      "rounded px-2.5 py-1 text-[11px] font-medium",
                      pickerCategory === cat.id
                        ? "bg-[#FFFFFF] text-[#141815]"
                        : "text-[#5C635E]"
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
                {([0.5, 1.0] as PackWeight[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setPickerWeight(w)}
                    className={cn(
                      "font-tabular rounded px-2.5 py-1 text-xs font-medium",
                      pickerWeight === w
                        ? "bg-[#143628] text-[#FFFFFF]"
                        : "text-[#5C635E]"
                    )}
                  >
                    {w === 0.5 ? "0.5 kg" : "1 kg"}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#E7E5E0]">
              {filteredPickerProducts.map((prod) => {
                const price =
                  pickerWeight === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      addPlannerItem(
                        activePicker.day,
                        activePicker.slot,
                        prod.id,
                        pickerWeight
                      );
                      setActivePicker(null);
                    }}
                    className="transition-editorial flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#FBFBF9]"
                  >
                    <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-md border border-[#E7E5E0] bg-[#F5F4F0]">
                      <Image
                        src={prod.imageUrl}
                        alt={prod.imageAlt}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#141815]">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-[#143628]">
                        {prod.marathiName} ({prod.marathiTranslit})
                      </div>
                    </div>
                    <span className="font-tabular rounded-md bg-[#143628] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF]">
                      {formatINR(price)} +
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Subscription Summary Footer */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E5E0] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <div className="text-[11px] text-[#5C635E]">Weekly Weight</div>
              <div className="font-tabular text-sm font-semibold text-[#141815]">
                {stats.totalWeightKg.toFixed(1)} kg • {stats.scheduledSlots}{" "}
                slots
              </div>
            </div>

            <div className="h-7 w-px bg-[#E7E5E0] hidden sm:block" />

            <div>
              <div className="text-[11px]">
                {stats.discountEligible ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#C2410C]">
                    <Sparkles className="h-3 w-3" />
                    15% OFF (−{formatINR(stats.discountAmount)})
                  </span>
                ) : (
                  <span className="text-[#5C635E]">
                    Add {formatINR(Math.max(1, 501 - stats.subtotal))} for 15%
                    OFF
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-tabular text-base font-semibold text-[#141815]">
                  {formatINR(stats.total)}
                </span>
                {stats.discountEligible && (
                  <span className="font-tabular text-xs text-[#5C635E] line-through">
                    {formatINR(stats.subtotal)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeSocietyName}
              onChange={(e) =>
                setSavedAddress((prev) => ({
                  ...prev,
                  societyName: e.target.value,
                }))
              }
              className="h-9 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 text-xs text-[#141815]"
            >
              {locality.societies.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({locality.name})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={savedAddress.flatNumber}
              onChange={(e) =>
                setSavedAddress((prev) => ({
                  ...prev,
                  flatNumber: e.target.value,
                }))
              }
              placeholder="Flat No."
              className="h-9 w-24 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 text-xs text-[#141815]"
            />

            {activatedOrder || subscriptionActive ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Plan Active
                </span>
                {activatedOrder && (
                  <a
                    href={buildWhatsAppOrderUrl(
                      activatedOrder,
                      "Weekly Subscription"
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#25D366] px-3.5 text-xs font-semibold text-white hover:bg-[#20bd5a]"
                  >
                    <span>WhatsApp</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubscribe}
                disabled={stats.totalPacks === 0}
                className="transition-editorial inline-flex h-9 items-center gap-1.5 rounded-md bg-[#143628] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e] disabled:opacity-40"
              >
                {!user && <Lock className="h-3.5 w-3.5 text-[#F59E0B]" />}
                <span>Subscribe &amp; Pay Upfront</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <CartDrawer />
      <OrdersDrawer />
    </div>
  );
}
