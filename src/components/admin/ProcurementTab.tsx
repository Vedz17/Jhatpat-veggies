"use client";

import React, { useMemo, useState } from "react";
import { Download, MessageCircle, Printer } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { DAYS_OF_WEEK } from "@/data/seed";
import { DeliverySlot, Order, Product, WeeklyPlan } from "@/types";
import { cn, formatINR } from "@/lib/utils";

type Horizon = "TODAY" | "TOMORROW" | "NEXT_7_DAYS";

interface ProcurementRow {
  product: Product;
  oneKgCount: number;
  halfKgCount: number;
  preppedKg: number;
  rawExactKg: number;
  trimLossKg: number;
  rawBuyKg: number;
  estMandiCost: number;
  orderRevenue: number;
}

function roundUpHalfKg(kg: number): number {
  return Math.ceil(kg * 2) / 2;
}

export function ProcurementTab({
  slotFilter,
}: {
  slotFilter: "ALL" | DeliverySlot;
}) {
  const { products, orders, weeklyPlan, subscriptionActive } = useStore();
  const [horizon, setHorizon] = useState<Horizon>("TODAY");

  const rows = useMemo<ProcurementRow[]>(() => {
    const map = new Map<
      string,
      { oneKg: number; halfKg: number; revenue: number }
    >();

    const addDemand = (
      productId: string,
      weightKg: number,
      qty: number,
      revenue: number
    ) => {
      const cur = map.get(productId) ?? { oneKg: 0, halfKg: 0, revenue: 0 };
      if (weightKg === 1.0) cur.oneKg += qty;
      else cur.halfKg += qty;
      cur.revenue += revenue;
      map.set(productId, cur);
    };

    // 1. Active non-cancelled orders matching horizon & slot
    orders
      .filter((o: Order) => {
        if (o.opsStatus === "CANCELLED") return false;
        if (horizon !== "NEXT_7_DAYS" && o.deliveryDay !== horizon) return false;
        if (slotFilter !== "ALL" && o.deliverySlot !== slotFilter) return false;
        return true;
      })
      .forEach((order) => {
        order.items.forEach((item) => {
          addDemand(
            item.productId,
            item.weightKg,
            item.quantity,
            item.unitPrice * item.quantity
          );
        });
      });

    // 2. Include 7-day Weekly Plan projections when viewing NEXT_7_DAYS (or active baseline)
    if (horizon === "NEXT_7_DAYS") {
      DAYS_OF_WEEK.forEach(({ key }) => {
        (["MORNING", "EVENING"] as DeliverySlot[]).forEach((slot) => {
          if (slotFilter !== "ALL" && slot !== slotFilter) return;
          (weeklyPlan as WeeklyPlan)[key][slot].forEach((si) => {
            const prod = products.find((p) => p.id === si.productId);
            if (!prod) return;
            const unitPrice =
              si.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
            addDemand(
              si.productId,
              si.weightKg,
              si.quantity,
              unitPrice * si.quantity
            );
          });
        });
      });
    }

    const result: ProcurementRow[] = [];
    map.forEach((val, productId) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const preppedKg = val.oneKg * 1.0 + val.halfKg * 0.5;
      const yieldFactor = Math.max(0.2, product.yieldPercentage / 100);
      const rawExactKg = preppedKg / yieldFactor;
      const trimLossKg = rawExactKg - preppedKg;
      const rawBuyKg = roundUpHalfKg(rawExactKg);
      const estMandiCost = Math.round(rawBuyKg * product.rawMandiCostPerKg);

      result.push({
        product,
        oneKgCount: val.oneKg,
        halfKgCount: val.halfKg,
        preppedKg,
        rawExactKg,
        trimLossKg,
        rawBuyKg,
        estMandiCost,
        orderRevenue: val.revenue,
      });
    });

    return result.sort((a, b) => b.rawBuyKg - a.rawBuyKg);
  }, [orders, weeklyPlan, products, horizon, slotFilter]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        preppedKg: acc.preppedKg + r.preppedKg,
        rawBuyKg: acc.rawBuyKg + r.rawBuyKg,
        mandiCost: acc.mandiCost + r.estMandiCost,
        revenue: acc.revenue + r.orderRevenue,
      }),
      { preppedKg: 0, rawBuyKg: 0, mandiCost: 0, revenue: 0 }
    );
  }, [rows]);

  const exportCSV = () => {
    const headers = [
      "Vegetable",
      "Marathi",
      "Category",
      "1kg Packs",
      "0.5kg Packs",
      "Prepped Net (kg)",
      "Yield %",
      "Trim Loss (kg)",
      "Raw Mandi Buy (kg)",
      "Est Mandi Cost (INR)",
      "Order Revenue (INR)",
    ];
    const lines = rows.map((r) => [
      `"${r.product.name}"`,
      `"${r.product.marathiName}"`,
      r.product.category === "READY_TO_COOK" ? "Ready to Cook" : "Sorted",
      r.oneKgCount,
      r.halfKgCount,
      r.preppedKg.toFixed(1),
      `${r.product.yieldPercentage}%`,
      r.trimLossKg.toFixed(1),
      r.rawBuyKg.toFixed(1),
      r.estMandiCost,
      r.orderRevenue,
    ]);
    const csv = [headers.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zatpat-mandi-buy-${horizon.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareWhatsApp = () => {
    const lines = rows
      .map(
        (r) =>
          `• *${r.rawBuyKg.toFixed(1)} kg* ${r.product.name} (${r.product.marathiName}) — [Net ${r.preppedKg.toFixed(1)}kg @ ${r.product.yieldPercentage}% yield]`
      )
      .join("\n");
    const msg = `🥬 *5:00 AM MANDI BUYING SLIP (${horizon})*\nSlot: ${slotFilter}\n\n${lines}\n\n*Total Raw Buy:* ${totals.rawBuyKg.toFixed(1)} kg\n*Est. Mandi Budget:* ${formatINR(totals.mandiCost)}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-5">
      {/* Horizon Selector + KPI Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-[#E7E5E0] bg-[#F3F2EE] p-0.5 self-start">
          {(
            [
              { id: "TODAY", label: "Today" },
              { id: "TOMORROW", label: "Tomorrow" },
              { id: "NEXT_7_DAYS", label: "Next 7 Days (incl. Planner)" },
            ] as { id: Horizon; label: string }[]
          ).map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setHorizon(h.id)}
              className={cn(
                "transition-editorial rounded-md px-3 py-1.5 text-xs font-medium",
                horizon === h.id
                  ? "bg-[#143628] text-[#FFFFFF]"
                  : "text-[#5C635E] hover:text-[#141815]"
              )}
            >
              {h.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={shareWhatsApp}
            className="transition-editorial inline-flex items-center gap-1.5 rounded-md bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#20bd5a]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Share on WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={exportCSV}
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
            <span>Print Mandi Slip</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4">
          <div className="text-[11px] font-medium text-[#5C635E]">
            Exact Raw Mandi Buy
          </div>
          <div className="font-tabular mt-1 text-2xl font-semibold text-[#143628]">
            {totals.rawBuyKg.toFixed(1)} kg
          </div>
          <div className="mt-0.5 text-[11px] text-[#5C635E]">
            Rounded up to 0.5 kg lots
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4">
          <div className="text-[11px] font-medium text-[#5C635E]">
            Prepped Net Demand
          </div>
          <div className="font-tabular mt-1 text-2xl font-semibold text-[#141815]">
            {totals.preppedKg.toFixed(1)} kg
          </div>
          <div className="mt-0.5 text-[11px] text-[#5C635E]">
            +{Math.max(0, totals.rawBuyKg - totals.preppedKg).toFixed(1)} kg
            trim buffer
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4">
          <div className="text-[11px] font-medium text-[#5C635E]">
            Est. Mandi Cost
          </div>
          <div className="font-tabular mt-1 text-2xl font-semibold text-[#141815]">
            {formatINR(totals.mandiCost)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#5C635E]">
            Based on morning raw rates
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4">
          <div className="text-[11px] font-medium text-[#5C635E]">
            Projected Order Revenue
          </div>
          <div className="font-tabular mt-1 text-2xl font-semibold text-emerald-700">
            {formatINR(totals.revenue)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#5C635E]">
            {subscriptionActive
              ? "Includes active subscription"
              : "Active orders"}
          </div>
        </div>
      </div>

      {/* Precision Procurement Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-[#E7E5E0] bg-[#F3F2EE] text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
            <tr>
              <th className="px-4 py-3">Vegetable (English + Marathi)</th>
              <th className="px-4 py-3">Prepped Net Demand</th>
              <th className="px-4 py-3">Yield % &amp; Trim Buffer</th>
              <th className="px-4 py-3 text-right">Raw Mandi Buy</th>
              <th className="px-4 py-3 text-right">Mandi Cost vs Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E5E0]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-[#5C635E]"
                >
                  No active orders or subscription items for this horizon.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.product.id} className="hover:bg-[#FBFBF9]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#141815]">
                      {r.product.name}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-[#143628]">
                        {r.product.marathiName}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          r.product.category === "READY_TO_COOK"
                            ? "bg-amber-50 text-amber-900 border border-amber-200"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        )}
                      >
                        {r.product.category === "READY_TO_COOK"
                          ? "Ready to Cook"
                          : "Sorted"}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-tabular font-semibold text-[#141815]">
                      {r.preppedKg.toFixed(1)} kg prepped
                    </div>
                    <div className="font-tabular text-[11px] text-[#5C635E]">
                      {r.oneKgCount} × 1 kg + {r.halfKgCount} × 0.5 kg
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-tabular font-medium text-[#141815]">
                      {r.product.yieldPercentage}% yield
                    </div>
                    <div className="font-tabular text-[11px] text-[#C2410C]">
                      +{r.trimLossKg.toFixed(1)} kg trim loss
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <span className="font-tabular inline-flex rounded-md bg-[#143628] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF]">
                      {r.rawBuyKg.toFixed(1)} kg Raw
                    </span>
                    <div className="font-tabular text-[10px] text-[#5C635E] mt-0.5">
                      exact {r.rawExactKg.toFixed(2)} kg
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="font-tabular font-semibold text-[#141815]">
                      {formatINR(r.orderRevenue)} rev
                    </div>
                    <div className="font-tabular text-[11px] text-[#5C635E]">
                      {formatINR(r.estMandiCost)} mandi cost
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
