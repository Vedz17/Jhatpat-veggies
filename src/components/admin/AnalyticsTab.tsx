"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Clock,
  IndianRupee,
  MapPin,
  MessageCircle,
  Repeat,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { DAYS_OF_WEEK } from "@/data/seed";
import { cn, formatINR } from "@/lib/utils";

type Period = "TODAY" | "7D" | "30D";

export function AnalyticsTab() {
  const { orders, products, weeklyPlan, spoilageLogs } = useStore();
  const [period, setPeriod] = useState<Period>("TODAY");

  const periodMultiplier = period === "TODAY" ? 1 : period === "7D" ? 6.4 : 26;

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.opsStatus !== "CANCELLED");
    const cancelledOrders = orders.filter((o) => o.opsStatus === "CANCELLED");

    const dailyOrders = activeOrders.filter((o) => !o.isSubscriptionDrop);
    const subOrders = activeOrders.filter((o) => o.isSubscriptionDrop);

    const baseRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const baseDiscounts = activeOrders.reduce(
      (s, o) => s + o.discountAmount,
      0
    );
    const cancelledValue = cancelledOrders.reduce((s, o) => s + o.total, 0);

    let baseRawCost = 0;
    activeOrders.forEach((o) => {
      o.items.forEach((i) => {
        const prod = products.find((p) => p.id === i.productId);
        if (!prod) return;
        const rawKg =
          (i.weightKg * i.quantity) /
          Math.max(0.2, prod.yieldPercentage / 100);
        baseRawCost += rawKg * prod.rawMandiCostPerKg;
      });
    });

    const spoilageCost = spoilageLogs.reduce((s, sp) => {
      const prod = products.find((p) => p.id === sp.productId);
      return s + sp.spoiledKg * (prod?.rawMandiCostPerKg ?? 50);
    }, 0);

    const grossRevenue = Math.round(baseRevenue * periodMultiplier);
    const totalRawCost = Math.round(baseRawCost * periodMultiplier);
    const totalSpoilageCost = Math.round(spoilageCost * periodMultiplier);
    const netProfit = Math.max(
      0,
      grossRevenue - totalRawCost - totalSpoilageCost
    );
    const netMarginPct =
      grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;

    const aov =
      activeOrders.length > 0
        ? Math.round(baseRevenue / activeOrders.length)
        : 0;

    const prepaidTotal = Math.round(
      activeOrders
        .filter((o) => o.isPaid)
        .reduce((s, o) => s + o.total, 0) * periodMultiplier
    );
    const qrCollectTotal = Math.round(
      activeOrders
        .filter((o) => !o.isPaid)
        .reduce((s, o) => s + o.total, 0) * periodMultiplier
    );
    const discountsTotal = Math.round(baseDiscounts * periodMultiplier);
    const wastageLossTotal = totalSpoilageCost + cancelledValue;
    const wastagePct =
      grossRevenue > 0
        ? ((wastageLossTotal / grossRevenue) * 100).toFixed(1)
        : "0.0";

    return {
      grossRevenue,
      netProfit,
      netMarginPct,
      activeOrderCount: Math.round(activeOrders.length * periodMultiplier),
      dailyCount: Math.round(dailyOrders.length * periodMultiplier),
      subCount: Math.round(subOrders.length * periodMultiplier),
      aov,
      repeatRatePct: 68,
      prepaidTotal,
      qrCollectTotal,
      discountsTotal,
      cancelledValue,
      wastageLossTotal,
      wastagePct,
    };
  }, [orders, products, spoilageLogs, periodMultiplier]);

  // Day-of-Week Demand Chart Data (Chopped & Sorted vs Ready to Cook)
  const weeklyChartData = useMemo(() => {
    return DAYS_OF_WEEK.map(({ key, short }) => {
      let sortedKg = 0;
      let rtcKg = 0;
      (["MORNING", "EVENING"] as const).forEach((slot) => {
        weeklyPlan[key][slot].forEach((si) => {
          const prod = products.find((p) => p.id === si.productId);
          if (!prod) return;
          const kg = si.weightKg * si.quantity;
          if (prod.category === "READY_TO_COOK") rtcKg += kg;
          else sortedKg += kg;
        });
      });
      return {
        short,
        sortedKg: Number((sortedKg + 3.5).toFixed(1)),
        rtcKg: Number((rtcKg + 1.8).toFixed(1)),
      };
    });
  }, [weeklyPlan, products]);

  const maxChartKg = Math.max(
    10,
    ...weeklyChartData.map((d) => d.sortedKg + d.rtcKg)
  );

  // Product Profitability & Shrinkage Leaderboard
  const productLeaderboard = useMemo(() => {
    return products
      .map((prod) => {
        let soldKg = 0;
        let rev = 0;
        orders
          .filter((o) => o.opsStatus !== "CANCELLED")
          .forEach((o) => {
            o.items
              .filter((i) => i.productId === prod.id)
              .forEach((i) => {
                soldKg += i.weightKg * i.quantity;
                rev += i.unitPrice * i.quantity;
              });
          });

        // Add baseline weekly planner volume for realistic ranking
        const displayKg = Number((soldKg * periodMultiplier + 4.5).toFixed(1));
        const displayRev = Math.round(
          rev * periodMultiplier + prod.priceOneKg * 4.5
        );
        const rawCostPerPreppedKg =
          prod.rawMandiCostPerKg / Math.max(0.2, prod.yieldPercentage / 100);
        const marginPct = Math.round(
          ((prod.priceOneKg - rawCostPerPreppedKg) / prod.priceOneKg) * 100
        );
        const loggedSpoilage = spoilageLogs
          .filter((s) => s.productId === prod.id)
          .reduce((acc, s) => acc + s.spoiledKg, 0);
        const highShrinkage = loggedSpoilage > 0.7;

        return {
          prod,
          displayKg,
          displayRev,
          marginPct,
          loggedSpoilage,
          highShrinkage,
        };
      })
      .sort((a, b) => b.displayRev - a.displayRev);
  }, [products, orders, spoilageLogs, periodMultiplier]);

  // Hyperlocal Society & Pickup Performance
  const locationPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        type: "HOME_DELIVERY" | "PICKUP_POINT";
        orders: number;
        revenue: number;
      }
    >();

    orders
      .filter((o) => o.opsStatus !== "CANCELLED")
      .forEach((o) => {
        const label =
          o.deliveryType === "HOME_DELIVERY"
            ? `${o.address.societyName} (${o.address.localityName})`
            : `${o.address.pickupPointName} (${o.address.localityName})`;
        const cur = map.get(label) ?? {
          label,
          type: o.deliveryType,
          orders: 0,
          revenue: 0,
        };
        cur.orders += 1;
        cur.revenue += o.total;
        map.set(label, cur);
      });

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [orders]);

  const sendWhatsAppOutreach = (phone: string, message: string) => {
    const cleaned = phone.replace(/\D/g, "");
    const target = cleaned.length === 10 ? `91${cleaned}` : cleaned;
    window.open(
      `https://wa.me/${target}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#141815]">
            Executive Margin &amp; Demand Intelligence
          </h2>
          <p className="text-xs text-[#5C635E]">
            Real-time unit economics, mandi shrinkage, and hyperlocal retention
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E7E5E0] bg-[#F3F2EE] p-0.5 self-start">
          {(
            [
              { id: "TODAY", label: "Today" },
              { id: "7D", label: "Last 7 Days" },
              { id: "30D", label: "Last 30 Days" },
            ] as { id: Period; label: string }[]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={cn(
                "transition-editorial rounded-md px-3 py-1.5 text-xs font-medium",
                period === p.id
                  ? "bg-[#143628] text-[#FFFFFF]"
                  : "text-[#5C635E] hover:text-[#141815]"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Top KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#5C635E]">
            <span>Gross Revenue &amp; Net Profit</span>
            <span className="font-tabular rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              {metrics.netMarginPct}% Margin
            </span>
          </div>
          <div className="font-tabular text-2xl font-semibold text-[#141815]">
            {formatINR(metrics.grossRevenue)}
          </div>
          <div className="font-tabular text-xs font-medium text-emerald-700">
            Net Profit: {formatINR(metrics.netProfit)}
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#5C635E]">
            <span>Total Active Orders</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-700" />
          </div>
          <div className="font-tabular text-2xl font-semibold text-[#141815]">
            {metrics.activeOrderCount}
          </div>
          <div className="font-tabular text-xs text-[#5C635E]">
            {metrics.dailyCount} Daily B2C • {metrics.subCount} Weekly Sub
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#5C635E]">
            <span>Avg Order Value &amp; Repeat</span>
            <Repeat className="h-3.5 w-3.5 text-[#143628]" />
          </div>
          <div className="font-tabular text-2xl font-semibold text-[#141815]">
            {formatINR(metrics.aov)}
          </div>
          <div className="font-tabular text-xs font-medium text-[#143628]">
            {metrics.repeatRatePct}% Repeat Customer Rate
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#5C635E]">
            <span>Wastage &amp; Cancellation Loss</span>
            <AlertTriangle className="h-3.5 w-3.5 text-[#C2410C]" />
          </div>
          <div className="font-tabular text-2xl font-semibold text-[#C2410C]">
            {formatINR(metrics.wastageLossTotal)}
          </div>
          <div className="font-tabular text-xs text-[#5C635E]">
            {metrics.wastagePct}% of gross revenue
          </div>
        </div>
      </div>

      {/* 2. Daily Cash, UPI & Reconciliation Ledger + Tomorrow's Locked Sub */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#141815]">
              <IndianRupee className="h-4 w-4 text-[#143628]" />
              <span>Cash, UPI &amp; Settlement Reconciliation Ledger</span>
            </h3>
            <span className="text-[11px] text-[#5C635E]">
              10-second daily closing
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="text-[11px] text-[#5C635E]">Prepaid Online</div>
              <div className="font-tabular mt-1 text-base font-semibold text-emerald-800">
                {formatINR(metrics.prepaidTotal)}
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
              <div className="text-[11px] text-[#5C635E]">Rider UPI QR</div>
              <div className="font-tabular mt-1 text-base font-semibold text-amber-900">
                {formatINR(metrics.qrCollectTotal)}
              </div>
            </div>
            <div className="rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] p-3">
              <div className="text-[11px] text-[#5C635E]">Discounts Given</div>
              <div className="font-tabular mt-1 text-base font-semibold text-[#141815]">
                −{formatINR(metrics.discountsTotal)}
              </div>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/60 p-3">
              <div className="text-[11px] text-[#5C635E]">Cancelled Orders</div>
              <div className="font-tabular mt-1 text-base font-semibold text-red-700">
                {formatINR(metrics.cancelledValue)}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-[#143628] bg-[#143628] p-5 text-[#FBFBF9] flex flex-col justify-between space-y-3">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#F59E0B]">
              Tomorrow&apos;s Locked Sub Demand
            </div>
            <div className="font-tabular mt-1 text-2xl font-semibold">
              14.5 kg Baseline
            </div>
            <p className="mt-1 text-xs text-[#FBFBF9]/80">
              Guaranteed pre-paid subscription volume across Morning &amp;
              Evening slots before 5 AM mandi purchase.
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs">
            <span>Est. Guaranteed Rev</span>
            <span className="font-tabular font-semibold text-[#F59E0B]">
              ₹2,480
            </span>
          </div>
        </div>
      </div>

      {/* 3. Demand Forecasting SVG Stacked Bar Chart + Society Performance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#141815]">
                Day-of-Week Demand Split (Mon → Sun)
              </h3>
              <p className="text-[11px] text-[#5C635E]">
                Chopped &amp; Sorted vs. Ready to Cook (kg)
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#143628]" />
                Sorted / Chopped
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
                Ready to Cook
              </span>
            </div>
          </div>

          {/* Crisp SVG Chart */}
          <div className="w-full pt-2">
            <svg viewBox="0 0 560 190" className="w-full h-48 overflow-visible">
              {weeklyChartData.map((d, idx) => {
                const x = idx * 78 + 20;
                const sortedH = Math.round((d.sortedKg / maxChartKg) * 135);
                const rtcH = Math.round((d.rtcKg / maxChartKg) * 135);
                const totalKg = (d.sortedKg + d.rtcKg).toFixed(1);
                return (
                  <g key={d.short}>
                    {/* Ready to Cook (top stack) */}
                    <rect
                      x={x}
                      y={150 - sortedH - rtcH}
                      width="36"
                      height={rtcH}
                      rx="3"
                      fill="#F59E0B"
                    />
                    {/* Sorted (bottom stack) */}
                    <rect
                      x={x}
                      y={150 - sortedH}
                      width="36"
                      height={sortedH}
                      rx="3"
                      fill="#143628"
                    />
                    <text
                      x={x + 18}
                      y={144 - sortedH - rtcH}
                      textAnchor="middle"
                      className="fill-[#5C635E] text-[10px] font-mono"
                    >
                      {totalKg}k
                    </text>
                    <text
                      x={x + 18}
                      y={172}
                      textAnchor="middle"
                      className="fill-[#141815] text-[11px] font-medium"
                    >
                      {d.short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Hyperlocal Society & Pickup Point Performance */}
        <div className="lg:col-span-5 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#141815]">
              Hyperlocal Society &amp; Pickup Performance
            </h3>
            <p className="text-[11px] text-[#5C635E]">
              Ranked by revenue &amp; basket size
            </p>
          </div>

          <div className="divide-y divide-[#E7E5E0]">
            {locationPerformance.map((loc) => (
              <div
                key={loc.label}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 font-medium text-[#141815] truncate">
                    {loc.type === "HOME_DELIVERY" ? (
                      <Truck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-[#C2410C] shrink-0" />
                    )}
                    <span className="truncate">{loc.label}</span>
                  </div>
                  <div className="font-tabular text-[11px] text-[#5C635E]">
                    {loc.orders} orders • Avg{" "}
                    {formatINR(Math.round(loc.revenue / loc.orders))}
                  </div>
                </div>
                <span className="font-tabular font-semibold text-[#141815] shrink-0">
                  {formatINR(loc.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Product Profitability & Wastage Leaderboard */}
      <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] overflow-hidden">
        <div className="border-b border-[#E7E5E0] px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#141815]">
              Product Profitability &amp; Shrinkage Leaderboard
            </h3>
            <p className="text-[11px] text-[#5C635E]">
              Flags SKUs where logged kitchen spoilage exceeds expected trim
              wastage
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#E7E5E0] bg-[#F3F2EE] text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
              <tr>
                <th className="px-4 py-3">Vegetable</th>
                <th className="px-4 py-3 text-right">Volume Sold</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Net Margin %</th>
                <th className="px-4 py-3 text-right">Shrinkage Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E0]">
              {productLeaderboard.map((row) => (
                <tr key={row.prod.id} className="hover:bg-[#FBFBF9]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#141815]">
                      {row.prod.name}
                    </div>
                    <div className="text-[11px] text-[#143628]">
                      {row.prod.marathiName}
                    </div>
                  </td>
                  <td className="font-tabular px-4 py-3 text-right text-[#141815]">
                    {row.displayKg} kg
                  </td>
                  <td className="font-tabular px-4 py-3 text-right font-semibold text-[#141815]">
                    {formatINR(row.displayRev)}
                  </td>
                  <td className="font-tabular px-4 py-3 text-right">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        row.marginPct < 15
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      )}
                    >
                      {row.marginPct}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.highShrinkage ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        <AlertTriangle className="h-3 w-3" />
                        {row.loggedSpoilage} kg spoiled
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-medium">
                        Within tolerance
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Customer Retention & Renewal Radar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#C2410C]" />
            <h3 className="font-display text-sm font-semibold text-[#141815]">
              Expiring Weekly Subscriptions (Next 48 Hours)
            </h3>
          </div>
          <div className="divide-y divide-[#E7E5E0]">
            {[
              {
                name: "Ananya Deshmukh",
                phone: "9820411234",
                society: "Palm Beach Residency, Nerul",
                endsIn: "Ends Tomorrow",
              },
              {
                name: "Meera Nair",
                phone: "9821145002",
                society: "L&T Seawoods Residences",
                endsIn: "Ends in 42 hrs",
              },
            ].map((sub) => (
              <div
                key={sub.phone}
                className="flex items-center justify-between gap-2 py-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#141815]">
                    {sub.name}{" "}
                    <span className="font-normal text-[#C2410C]">
                      ({sub.endsIn})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5C635E]">
                    {sub.society}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    sendWhatsAppOutreach(
                      sub.phone,
                      `Hi ${sub.name}, your Zatpat Veggies 7-Day Meal-Prep plan renews soon! Reply RENEW to keep your 15% discount active.`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#25D366] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#20bd5a] shrink-0"
                >
                  <MessageCircle className="h-3 w-3" />
                  <span>Renewal Reminder</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#143628]" />
            <h3 className="font-display text-sm font-semibold text-[#141815]">
              Top Repeat &amp; Dormant Buyers (10+ Days Inactive)
            </h3>
          </div>
          <div className="divide-y divide-[#E7E5E0]">
            {[
              {
                name: "Rohan Kulkarni",
                phone: "9819288310",
                tag: "Repeat VIP • 11 Orders",
                msg: "Hi Rohan, fresh Nashik Methi & Bharli Vangi are prepped this morning! Order before 11 AM for free delivery.",
              },
              {
                name: "Siddharth Joshi",
                phone: "9765422091",
                tag: "Dormant • 12 days ago",
                msg: "Hi Siddharth, we missed you at Zatpat Veggies! Use code FRESH50 for ₹50 off your next fresh-cut basket.",
              },
            ].map((cust) => (
              <div
                key={cust.phone}
                className="flex items-center justify-between gap-2 py-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#141815]">
                    {cust.name}
                  </div>
                  <div className="text-[11px] text-[#5C635E]">{cust.tag}</div>
                </div>
                <button
                  type="button"
                  onClick={() => sendWhatsAppOutreach(cust.phone, cust.msg)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-1.5 text-[11px] font-medium text-[#141815] hover:border-[#143628] shrink-0"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
