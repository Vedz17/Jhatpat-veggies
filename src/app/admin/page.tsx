"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Check,
  CheckCircle2,
  IndianRupee,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBasket,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { AdminModule, DeliveryDayFilter, DeliverySlot } from "@/types";
import { cn, formatWeight } from "@/lib/utils";
import { ProcurementTab } from "@/components/admin/ProcurementTab";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { RatesStockTab } from "@/components/admin/RatesStockTab";
import { AccessControlTab } from "@/components/admin/AccessControlTab";

interface ActiveAdminSession {
  accountType: "OWNER" | "STAFF";
  name: string;
  roleLabel: string;
  allowedModules: AdminModule[];
}

type SlotFilter = "ALL" | DeliverySlot;

const ALL_TABS: {
  id: AdminModule;
  label: string;
  icon: React.ElementType;
  ownerOnly?: boolean;
}[] = [
  { id: "PURCHASE", label: "Purchase & Mandi", icon: ShoppingBasket },
  { id: "PACKAGING", label: "Packaging Queue", icon: Package },
  { id: "DELIVERY", label: "Delivery Manifest", icon: Truck },
  { id: "ANALYTICS", label: "Analytics & Insights", icon: BarChart3 },
  { id: "RATES_STOCK", label: "Rates, Stock & Spoilage", icon: IndianRupee },
  {
    id: "ACCESS_CONTROL",
    label: "Access & Permissions",
    icon: ShieldCheck,
    ownerOnly: true,
  },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { orders, updateOrderStatus } = useStore();

  const [session, setSession] = useState<ActiveAdminSession | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminModule>("PURCHASE");
  const [dayFilter, setDayFilter] = useState<DeliveryDayFilter>("TODAY");
  const [slotFilter, setSlotFilter] = useState<SlotFilter>("ALL");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/me", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.session) {
          const reason = data?.code === "ACCESS_REVOKED" ? "?reason=revoked" : "";
          router.replace(`/admin/login${reason}`);
          return;
        }
        setSession(data.session);
        if (
          data.session.allowedModules.length > 0 &&
          !data.session.allowedModules.includes("PURCHASE")
        ) {
          setActiveTab(data.session.allowedModules[0]);
        }
      } catch {
        router.replace("/admin/login");
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const handleAdminLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    router.push("/admin/login");
    router.refresh();
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.opsStatus === "CANCELLED") return false;
      if (o.deliveryDay !== dayFilter) return false;
      if (slotFilter !== "ALL" && o.deliverySlot !== slotFilter) return false;
      return true;
    });
  }, [orders, dayFilter, slotFilter]);

  const homeDeliveryGroups = useMemo(() => {
    const groups = new Map<string, typeof filteredOrders>();
    filteredOrders
      .filter((o) => o.deliveryType === "HOME_DELIVERY")
      .forEach((o) => {
        const key = `${o.address.societyName ?? "Unknown Society"} (${o.address.localityName})`;
        const list = groups.get(key) ?? [];
        list.push(o);
        groups.set(key, list);
      });
    return Array.from(groups.entries());
  }, [filteredOrders]);

  const pickupDropGroups = useMemo(() => {
    const groups = new Map<string, typeof filteredOrders>();
    filteredOrders
      .filter((o) => o.deliveryType === "PICKUP_POINT")
      .forEach((o) => {
        const key = `${o.address.pickupPointName ?? "Pickup Hub"} (${o.address.localityName})`;
        const list = groups.get(key) ?? [];
        list.push(o);
        groups.set(key, list);
      });
    return Array.from(groups.entries());
  }, [filteredOrders]);

  const visibleTabs = useMemo(() => {
    if (!session) return [];
    return ALL_TABS.filter((t) => {
      if (t.ownerOnly && session.accountType !== "OWNER") return false;
      return session.allowedModules.includes(t.id);
    });
  }, [session]);

  if (authChecking || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFBF9] text-xs text-[#5C635E]">
        Verifying Ops Session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF9]">
      {/* Command Center Header */}
      <header className="sticky top-0 z-30 border-b border-[#E7E5E0] bg-[#FFFFFF]/95 backdrop-blur-md no-print">
        <div className="mx-auto max-w-[1360px] px-4 py-4 sm:px-6 lg:px-8 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#143628] text-[#FBFBF9] font-display text-xs font-semibold">
                ZV
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-lg font-semibold tracking-[-0.02em] text-[#141815]">
                    Zatpat Ops Command Center
                  </h1>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    {session.roleLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#5C635E]">
                  <span>Signed in as {session.name}</span>
                  <span>•</span>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1 hover:text-[#141815]"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Storefront
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(activeTab === "PACKAGING" || activeTab === "DELIVERY") && (
                <div className="inline-flex rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
                  {(["TODAY", "TOMORROW"] as DeliveryDayFilter[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDayFilter(d)}
                      className={cn(
                        "transition-editorial rounded-[5px] px-3 py-1 text-xs font-medium",
                        dayFilter === d
                          ? "bg-[#FFFFFF] text-[#141815] shadow-2xs"
                          : "text-[#5C635E]"
                      )}
                    >
                      {d === "TODAY" ? "Today" : "Tomorrow"}
                    </button>
                  ))}
                </div>
              )}

              {(activeTab === "PURCHASE" ||
                activeTab === "PACKAGING" ||
                activeTab === "DELIVERY") && (
                <div className="inline-flex rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
                  {(
                    [
                      { id: "ALL", label: "All Slots" },
                      { id: "MORNING", label: "Morning" },
                      { id: "EVENING", label: "Evening" },
                    ] as { id: SlotFilter; label: string }[]
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlotFilter(s.id)}
                      className={cn(
                        "transition-editorial rounded-[5px] px-2.5 py-1 text-xs font-medium",
                        slotFilter === s.id
                          ? "bg-[#FFFFFF] text-[#141815] shadow-2xs"
                          : "text-[#5C635E]"
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleAdminLogout}
                className="transition-editorial inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout Admin</span>
              </button>
            </div>
          </div>

          {/* Role-Filtered Navigation Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto border-t border-[#E7E5E0] pt-3">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "transition-editorial shrink-0 inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium",
                    active
                      ? "bg-[#143628] text-[#FFFFFF]"
                      : "text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active Tab Content */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === "PURCHASE" && <ProcurementTab slotFilter={slotFilter} />}

        {activeTab === "PACKAGING" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrders.length === 0 ? (
              <div className="col-span-full rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] py-12 text-center text-xs text-[#5C635E]">
                No packing slips for this date &amp; slot.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isPacked =
                  order.opsStatus === "PACKED" ||
                  order.opsStatus === "OUT_FOR_DELIVERY" ||
                  order.opsStatus === "DELIVERED";

                return (
                  <div
                    key={order.id}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border bg-[#FFFFFF] p-4 space-y-4",
                      isPacked ? "border-emerald-200" : "border-[#E7E5E0]"
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-tabular text-xs font-semibold text-[#141815]">
                              #{order.orderNumber}
                            </span>
                            {order.isSubscriptionDrop && (
                              <span className="rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-medium text-[#143628]">
                                Weekly Sub
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5C635E]">
                            {order.customerName} •{" "}
                            {order.deliverySlot === "MORNING"
                              ? "Morning 7–9 AM"
                              : "Evening 6–8 PM"}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            isPacked
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-amber-50 text-amber-900 border border-amber-200"
                          )}
                        >
                          {isPacked ? "PACKED" : "TO PACK"}
                        </span>
                      </div>

                      <div className="divide-y divide-[#E7E5E0] rounded-lg border border-[#E7E5E0] bg-[#FBFBF9]">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-tabular font-semibold text-[#143628]">
                                {item.quantity}×
                              </span>
                              <div>
                                <span className="font-medium text-[#141815]">
                                  {item.productName}
                                </span>
                                <span className="ml-1 text-[11px] text-[#5C635E]">
                                  ({item.marathiName})
                                </span>
                              </div>
                            </div>
                            <span className="font-tabular rounded bg-[#FFFFFF] border border-[#E7E5E0] px-1.5 py-0.5 text-[10px] font-semibold text-[#141815]">
                              {formatWeight(item.weightKg)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateOrderStatus(
                          order.id,
                          isPacked ? "CONFIRMED" : "PACKED"
                        )
                      }
                      className={cn(
                        "transition-editorial flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium",
                        isPacked
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "bg-[#143628] text-[#FFFFFF] hover:bg-[#0f291e]"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {isPacked ? "Packed ✓ (Undo)" : "Mark Packed"}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "DELIVERY" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Home Delivery */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-[#141815]">
                  <Truck className="h-4 w-4 text-emerald-700" />
                  <span>Home Delivery (Grouped by Society)</span>
                </h2>
                <span className="font-tabular text-xs text-[#5C635E]">
                  {homeDeliveryGroups.length} societies
                </span>
              </div>

              {homeDeliveryGroups.length === 0 ? (
                <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-8 text-center text-xs text-[#5C635E]">
                  No home deliveries for this filter.
                </div>
              ) : (
                homeDeliveryGroups.map(([societyTitle, groupOrders]) => (
                  <div
                    key={societyTitle}
                    className="overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]"
                  >
                    <div className="border-b border-[#E7E5E0] bg-[#F3F2EE] px-4 py-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#141815]">
                        {societyTitle}
                      </span>
                      <span className="font-tabular text-[11px] text-[#5C635E]">
                        {groupOrders.length} drops
                      </span>
                    </div>
                    <div className="divide-y divide-[#E7E5E0]">
                      {groupOrders.map((order) => {
                        const delivered = order.opsStatus === "DELIVERED";
                        return (
                          <div
                            key={order.id}
                            className="flex items-center justify-between gap-3 p-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-tabular text-xs font-semibold text-[#141815]">
                                  Flat {order.address.flatNumber}
                                </span>
                                <span className="text-xs text-[#5C635E]">
                                  • {order.customerName}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-tabular text-[11px] text-[#5C635E]">
                                  #{order.orderNumber}
                                </span>
                                <span
                                  className={cn(
                                    "font-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    order.isPaid
                                      ? "bg-emerald-50 text-emerald-800"
                                      : "bg-amber-50 text-amber-900"
                                  )}
                                >
                                  {order.paymentLabel}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={delivered}
                              onClick={() =>
                                updateOrderStatus(order.id, "DELIVERED")
                              }
                              className={cn(
                                "transition-editorial inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium",
                                delivered
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-[#143628] text-[#FFFFFF] hover:bg-[#0f291e]"
                              )}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>
                                {delivered ? "Delivered" : "Mark Delivered"}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pickup Point Drops */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-[#141815]">
                  <MapPin className="h-4 w-4 text-[#C2410C]" />
                  <span>Pickup Point Drops (Orders &lt; ₹100)</span>
                </h2>
                <span className="font-tabular text-xs text-[#5C635E]">
                  {pickupDropGroups.length} hubs
                </span>
              </div>

              {pickupDropGroups.length === 0 ? (
                <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-8 text-center text-xs text-[#5C635E]">
                  No pickup point drops for this filter.
                </div>
              ) : (
                pickupDropGroups.map(([hubTitle, groupOrders]) => (
                  <div
                    key={hubTitle}
                    className="overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]"
                  >
                    <div className="border-b border-[#E7E5E0] bg-[#F3F2EE] px-4 py-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#141815]">
                        {hubTitle}
                      </span>
                      <span className="font-tabular text-[11px] text-[#5C635E]">
                        {groupOrders.length} drops
                      </span>
                    </div>
                    <div className="divide-y divide-[#E7E5E0]">
                      {groupOrders.map((order) => {
                        const delivered = order.opsStatus === "DELIVERED";
                        return (
                          <div
                            key={order.id}
                            className="flex items-center justify-between gap-3 p-4"
                          >
                            <div className="space-y-1">
                              <div className="text-xs font-semibold text-[#141815]">
                                {order.customerName}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-tabular text-[11px] text-[#5C635E]">
                                  #{order.orderNumber}
                                </span>
                                <span
                                  className={cn(
                                    "font-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    order.isPaid
                                      ? "bg-emerald-50 text-emerald-800"
                                      : "bg-amber-50 text-amber-900"
                                  )}
                                >
                                  {order.paymentLabel}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={delivered}
                              onClick={() =>
                                updateOrderStatus(order.id, "DELIVERED")
                              }
                              className={cn(
                                "transition-editorial inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium",
                                delivered
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-[#143628] text-[#FFFFFF] hover:bg-[#0f291e]"
                              )}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>
                                {delivered ? "Delivered" : "Mark Delivered"}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "ANALYTICS" && <AnalyticsTab />}

        {activeTab === "RATES_STOCK" && <RatesStockTab />}

        {activeTab === "ACCESS_CONTROL" &&
          session.accountType === "OWNER" && <AccessControlTab />}
      </main>
    </div>
  );
}
