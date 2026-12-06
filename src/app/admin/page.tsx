"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  IndianRupee,
  LogOut,
  MapPin,
  Package,
  Printer,
  ShoppingBasket,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { DeliveryDayFilter, DeliverySlot, ProductCategory } from "@/types";
import { cn, formatWeight } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { OrdersDrawer } from "@/components/OrdersDrawer";

type OpsTab = "PURCHASE" | "PACKAGING" | "DELIVERY";
type SlotFilter = "ALL" | DeliverySlot;

export default function AdminDashboardPage() {
  const router = useRouter();
  const { products, updateProductPrices, orders, updateOrderStatus } =
    useStore();

  const handleAdminLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    router.push("/admin/login");
    router.refresh();
  };

  const [activeTab, setActiveTab] = useState<OpsTab>("PURCHASE");
  const [dayFilter, setDayFilter] = useState<DeliveryDayFilter>("TODAY");
  const [slotFilter, setSlotFilter] = useState<SlotFilter>("ALL");
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);

  // Local draft prices for modal
  const [draftPrices, setDraftPrices] = useState<
    Record<string, { half: number; one: number }>
  >({});

  const openPriceModal = () => {
    const initial: Record<string, { half: number; one: number }> = {};
    products.forEach((p) => {
      initial[p.id] = { half: p.priceHalfKg, one: p.priceOneKg };
    });
    setDraftPrices(initial);
    setIsPriceModalOpen(true);
  };

  const saveAllPrices = () => {
    Object.entries(draftPrices).forEach(([id, vals]) => {
      updateProductPrices(id, vals.half, vals.one);
    });
    setIsPriceModalOpen(false);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.opsStatus === "CANCELLED") return false;
      if (o.deliveryDay !== dayFilter) return false;
      if (slotFilter !== "ALL" && o.deliverySlot !== slotFilter) return false;
      return true;
    });
  }, [orders, dayFilter, slotFilter]);

  // Purchase Team Aggregation
  const purchaseRows = useMemo(() => {
    const map = new Map<
      string,
      {
        productId: string;
        productName: string;
        category: ProductCategory;
        totalKg: number;
        oneKgCount: number;
        halfKgCount: number;
      }
    >();

    filteredOrders.forEach((order) => {
      order.items.forEach((item) => {
        const existing = map.get(item.productId) ?? {
          productId: item.productId,
          productName: item.productName,
          category: item.category,
          totalKg: 0,
          oneKgCount: 0,
          halfKgCount: 0,
        };
        existing.totalKg += item.weightKg * item.quantity;
        if (item.weightKg === 1.0) existing.oneKgCount += item.quantity;
        else existing.halfKgCount += item.quantity;
        map.set(item.productId, existing);
      });
    });

    return Array.from(map.values()).sort((a, b) => b.totalKg - a.totalKg);
  }, [filteredOrders]);

  const totalPurchaseKg = useMemo(
    () => purchaseRows.reduce((s, r) => s + r.totalKg, 0),
    [purchaseRows]
  );

  // Delivery Team Grouping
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

  const exportPurchaseCSV = () => {
    const headers = ["Vegetable", "Category", "Total Kg", "1 kg Packs", "0.5 kg Packs"];
    const lines = purchaseRows.map((r) => [
      `"${r.productName}"`,
      r.category === "READY_TO_COOK" ? "Ready to Cook" : "Sorted",
      r.totalKg.toFixed(1),
      r.oneKgCount,
      r.halfKgCount,
    ]);
    const csv = [headers.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zatpat-purchase-${dayFilter.toLowerCase()}-${slotFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF9]">
      <Navbar />

      {/* Top Operations Control Bar */}
      <section className="border-b border-[#E7E5E0] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1360px] px-4 py-5 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C635E] hover:text-[#141815] no-print"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Storefront
              </Link>
              <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#141815]">
                Kitchen &amp; Dispatch Operations
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              {/* Date Filter */}
              <div className="inline-flex rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
                {(["TODAY", "TOMORROW"] as DeliveryDayFilter[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDayFilter(d)}
                    className={cn(
                      "transition-editorial rounded-[5px] px-3 py-1.5 text-xs font-medium",
                      dayFilter === d
                        ? "bg-[#FFFFFF] text-[#141815] border border-[#E7E5E0]"
                        : "text-[#5C635E] hover:text-[#141815]"
                    )}
                  >
                    {d === "TODAY" ? "Today" : "Tomorrow"}
                  </button>
                ))}
              </div>

              {/* Slot Filter */}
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
                      "transition-editorial rounded-[5px] px-3 py-1.5 text-xs font-medium",
                      slotFilter === s.id
                        ? "bg-[#FFFFFF] text-[#141815] border border-[#E7E5E0]"
                        : "text-[#5C635E] hover:text-[#141815]"
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Live Daily Market Price Modal Trigger */}
              <button
                type="button"
                onClick={openPriceModal}
                className="transition-editorial inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#133024]"
              >
                <IndianRupee className="h-3.5 w-3.5" />
                <span>Edit Daily Market Rates</span>
              </button>

              <button
                type="button"
                onClick={handleAdminLogout}
                className="transition-editorial inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout Admin</span>
              </button>
            </div>
          </div>

          {/* 3 Role-Specific Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-t border-[#E7E5E0] pt-3 no-print">
            {(
              [
                {
                  id: "PURCHASE",
                  label: "1. Purchase Team",
                  icon: ShoppingBasket,
                },
                {
                  id: "PACKAGING",
                  label: "2. Packaging Team",
                  icon: Package,
                },
                {
                  id: "DELIVERY",
                  label: "3. Delivery Team",
                  icon: Truck,
                },
              ] as { id: OpsTab; label: string; icon: React.ElementType }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "transition-editorial inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium",
                    active
                      ? "bg-[#1B4332] text-[#FFFFFF]"
                      : "text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* TAB 1: PURCHASE TEAM VIEW */}
        {activeTab === "PURCHASE" && (
          <div className="space-y-5">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#5C635E]">
                  Total Raw Procurement
                </div>
                <div className="font-tabular mt-1 text-2xl font-semibold text-[#141815]">
                  {totalPurchaseKg.toFixed(1)} kg
                </div>
              </div>
              <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#5C635E]">Unique Vegetables</div>
                <div className="font-tabular mt-1 text-2xl font-semibold text-[#141815]">
                  {purchaseRows.length} items
                </div>
              </div>
              <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-4">
                <div className="text-xs text-[#5C635E]">
                  Confirmed Orders + Sub Drops
                </div>
                <div className="font-tabular mt-1 text-2xl font-semibold text-[#141815]">
                  {filteredOrders.length} orders
                </div>
              </div>
            </div>

            {/* Table Header + Actions */}
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#141815]">
                Mandi Procurement Sheet ({dayFilter} • {slotFilter})
              </h2>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={exportPurchaseCSV}
                  className="transition-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#141815] hover:border-[#C7C4BC]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="transition-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#141815] hover:border-[#C7C4BC]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Procurement Table */}
            <div className="overflow-x-auto rounded-lg border border-[#E7E5E0] bg-[#FFFFFF]">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-[#E7E5E0] bg-[#F3F2EE] text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
                  <tr>
                    <th className="px-4 py-3">Vegetable</th>
                    <th className="px-4 py-3">Prep Type</th>
                    <th className="px-4 py-3 text-right">1 kg Packs</th>
                    <th className="px-4 py-3 text-right">0.5 kg Packs</th>
                    <th className="px-4 py-3 text-right">Total Raw Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5E0]">
                  {purchaseRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-[#5C635E]"
                      >
                        No orders scheduled for this filter.
                      </td>
                    </tr>
                  ) : (
                    purchaseRows.map((row) => (
                      <tr key={row.productId} className="hover:bg-[#FBFBF9]">
                        <td className="px-4 py-3 font-medium text-[#141815]">
                          {row.productName}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-medium",
                              row.category === "READY_TO_COOK"
                                ? "bg-[#FBF1EA] text-[#C86D3B]"
                                : "bg-[#E9F3ED] text-[#2D6A4F]"
                            )}
                          >
                            {row.category === "READY_TO_COOK"
                              ? "Ready to Cook"
                              : "Sorted"}
                          </span>
                        </td>
                        <td className="font-tabular px-4 py-3 text-right text-[#5C635E]">
                          {row.oneKgCount} × 1 kg
                        </td>
                        <td className="font-tabular px-4 py-3 text-right text-[#5C635E]">
                          {row.halfKgCount} × 0.5 kg
                        </td>
                        <td className="font-tabular px-4 py-3 text-right font-semibold text-[#141815]">
                          {row.totalKg.toFixed(1)} kg
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: PACKAGING TEAM VIEW */}
        {activeTab === "PACKAGING" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrders.length === 0 ? (
              <div className="col-span-full rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] py-12 text-center text-xs text-[#5C635E]">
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
                      "flex flex-col justify-between rounded-lg border bg-[#FFFFFF] p-4 space-y-4",
                      isPacked ? "border-[#D7E3DC]" : "border-[#E7E5E0]"
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-tabular text-xs font-semibold text-[#141815]">
                              {order.orderNumber}
                            </span>
                            {order.isSubscriptionDrop && (
                              <span className="rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-medium text-[#1B4332]">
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
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            isPacked
                              ? "bg-[#E9F3ED] text-[#2D6A4F]"
                              : "bg-[#FBF1EA] text-[#C86D3B]"
                          )}
                        >
                          {isPacked ? "PACKED" : "TO PACK"}
                        </span>
                      </div>

                      <div className="divide-y divide-[#E7E5E0] rounded-md border border-[#E7E5E0] bg-[#FBFBF9]">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-tabular font-semibold text-[#1B4332]">
                                {item.quantity}×
                              </span>
                              <span className="font-medium text-[#141815]">
                                {item.productName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-[#FFFFFF] border border-[#E7E5E0] px-1.5 py-0.5 text-[10px] text-[#5C635E]">
                                {item.category === "READY_TO_COOK"
                                  ? "Ready to Cook"
                                  : "Sorted"}
                              </span>
                              <span className="font-tabular rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#141815]">
                                {formatWeight(item.weightKg)}
                              </span>
                            </div>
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
                        "transition-editorial flex w-full items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium",
                        isPacked
                          ? "border border-[#D7E3DC] bg-[#F3F7F4] text-[#2D6A4F]"
                          : "bg-[#1B4332] text-[#FFFFFF] hover:bg-[#133024]"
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

        {/* TAB 3: DELIVERY TEAM VIEW */}
        {activeTab === "DELIVERY" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left: Home Delivery (Grouped by Society) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-[#141815]">
                  <Truck className="h-4 w-4 text-[#2D6A4F]" />
                  <span>Home Delivery (Grouped by Society)</span>
                </h2>
                <span className="font-tabular text-xs text-[#5C635E]">
                  {homeDeliveryGroups.length} societies
                </span>
              </div>

              {homeDeliveryGroups.length === 0 ? (
                <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-8 text-center text-xs text-[#5C635E]">
                  No home deliveries for this filter.
                </div>
              ) : (
                homeDeliveryGroups.map(([societyTitle, groupOrders]) => (
                  <div
                    key={societyTitle}
                    className="overflow-hidden rounded-lg border border-[#E7E5E0] bg-[#FFFFFF]"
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
                                  {order.orderNumber}
                                </span>
                                <span
                                  className={cn(
                                    "font-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    order.isPaid
                                      ? "bg-[#E9F3ED] text-[#2D6A4F]"
                                      : "bg-[#FBF1EA] text-[#C86D3B]"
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
                                  ? "bg-[#E9F3ED] text-[#2D6A4F]"
                                  : "bg-[#1B4332] text-[#FFFFFF] hover:bg-[#133024]"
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

            {/* Right: Pickup Point Drops */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-[#141815]">
                  <MapPin className="h-4 w-4 text-[#C86D3B]" />
                  <span>Pickup Point Drops (Orders &lt; ₹100)</span>
                </h2>
                <span className="font-tabular text-xs text-[#5C635E]">
                  {pickupDropGroups.length} hubs
                </span>
              </div>

              {pickupDropGroups.length === 0 ? (
                <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] p-8 text-center text-xs text-[#5C635E]">
                  No pickup point drops for this filter.
                </div>
              ) : (
                pickupDropGroups.map(([hubTitle, groupOrders]) => (
                  <div
                    key={hubTitle}
                    className="overflow-hidden rounded-lg border border-[#E7E5E0] bg-[#FFFFFF]"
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
                                  {order.orderNumber}
                                </span>
                                <span
                                  className={cn(
                                    "font-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    order.isPaid
                                      ? "bg-[#E9F3ED] text-[#2D6A4F]"
                                      : "bg-[#FBF1EA] text-[#C86D3B]"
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
                                  ? "bg-[#E9F3ED] text-[#2D6A4F]"
                                  : "bg-[#1B4332] text-[#FFFFFF] hover:bg-[#133024]"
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
      </main>

      {/* Live Editable Daily Market Price Modal */}
      {isPriceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setIsPriceModalOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E7E5E0] px-5 py-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#141815]">
                  Daily Mandi Rate Card (Live Storefront Sync)
                </h3>
                <p className="text-xs text-[#5C635E]">
                  Changes saved here update the storefront and cart prices
                  immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPriceModalOpen(false)}
                className="rounded p-1 text-[#5C635E] hover:bg-[#F3F2EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E7E5E0]">
              {products.map((prod) => {
                const draft = draftPrices[prod.id] ?? {
                  half: prod.priceHalfKg,
                  one: prod.priceOneKg,
                };
                return (
                  <div
                    key={prod.id}
                    className="grid grid-cols-12 items-center gap-3 px-5 py-3"
                  >
                    <div className="col-span-6">
                      <div className="text-xs font-semibold text-[#141815]">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-[#5C635E]">
                        {prod.category === "READY_TO_COOK"
                          ? "Ready to Cook"
                          : "Sorted"}
                      </div>
                    </div>

                    <div className="col-span-3">
                      <label className="block text-[10px] text-[#5C635E] mb-0.5">
                        0.5 kg (₹)
                      </label>
                      <input
                        type="number"
                        min={10}
                        value={draft.half}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({
                            ...prev,
                            [prod.id]: {
                              ...draft,
                              half: Number(e.target.value),
                            },
                          }))
                        }
                        className="font-tabular w-full rounded border border-[#E7E5E0] bg-[#FBFBF9] px-2 py-1 text-xs text-[#141815] focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>

                    <div className="col-span-3">
                      <label className="block text-[10px] text-[#5C635E] mb-0.5">
                        1 kg (₹)
                      </label>
                      <input
                        type="number"
                        min={15}
                        value={draft.one}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({
                            ...prev,
                            [prod.id]: {
                              ...draft,
                              one: Number(e.target.value),
                            },
                          }))
                        }
                        className="font-tabular w-full rounded border border-[#E7E5E0] bg-[#FBFBF9] px-2 py-1 text-xs text-[#141815] focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E7E5E0] bg-[#FBFBF9] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setIsPriceModalOpen(false)}
                className="rounded-md border border-[#E7E5E0] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#141815]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAllPrices}
                className="rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#133024]"
              >
                Save &amp; Publish Rates
              </button>
            </div>
          </div>
        </div>
      )}

      <CartDrawer />
      <OrdersDrawer />
    </div>
  );
}
