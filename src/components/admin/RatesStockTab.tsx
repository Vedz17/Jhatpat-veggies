"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { cn, formatINR } from "@/lib/utils";

export function RatesStockTab() {
  const {
    products,
    updateProductAdminMeta,
    orders,
    swapOrderProduct,
    spoilageLogs,
    logSpoilage,
  } = useStore();

  const [targetMarginPct, setTargetMarginPct] = useState(32);
  const [spoilageProductId, setSpoilageProductId] = useState(
    products[0]?.id ?? ""
  );
  const [spoilageKg, setSpoilageKg] = useState("0.5");
  const [swapChoices, setSwapChoices] = useState<Record<string, string>>({});

  const soldOutIds = useMemo(
    () => new Set(products.filter((p) => !p.isAvailable).map((p) => p.id)),
    [products]
  );

  const affectedOrders = useMemo(() => {
    if (soldOutIds.size === 0) return [];
    return orders.filter(
      (o) =>
        o.opsStatus !== "CANCELLED" &&
        o.opsStatus !== "DELIVERED" &&
        o.items.some((i) => soldOutIds.has(i.productId))
    );
  }, [orders, soldOutIds]);

  const inStockAlternatives = useMemo(
    () => products.filter((p) => p.isAvailable),
    [products]
  );

  const handleLogSpoilage = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(spoilageKg);
    if (!spoilageProductId || isNaN(val) || val <= 0) return;
    logSpoilage(spoilageProductId, val);
    setSpoilageKg("0.5");
  };

  return (
    <div className="space-y-6">
      {/* 1. Morning Rate & Margin Guard Sheet */}
      <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E7E5E0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#141815]">
              Morning Rate Card, Margin Guard &amp; Stock Controls
            </h2>
            <p className="text-xs text-[#5C635E]">
              Flags any SKU in red if net margin after 10% cart discount falls
              below 15%.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#5C635E]">Target Gross Margin:</span>
            <select
              value={targetMarginPct}
              onChange={(e) => setTargetMarginPct(Number(e.target.value))}
              className="font-tabular rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-1 text-xs font-medium text-[#141815]"
            >
              <option value={25}>25%</option>
              <option value={32}>32%</option>
              <option value={38}>38%</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead className="border-b border-[#E7E5E0] bg-[#F3F2EE] text-[11px] font-medium uppercase tracking-wider text-[#5C635E]">
              <tr>
                <th className="px-4 py-3">Vegetable (Yield %)</th>
                <th className="px-4 py-3">Mandi Raw ₹/kg</th>
                <th className="px-4 py-3">0.5 kg Sell ₹</th>
                <th className="px-4 py-3">1 kg Sell ₹</th>
                <th className="px-4 py-3">Net Margin (After 10%)</th>
                <th className="px-4 py-3">Daily Cap (kg)</th>
                <th className="px-4 py-3 text-right">Stock Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E0]">
              {products.map((prod) => {
                const effectiveCostPerKg =
                  prod.rawMandiCostPerKg /
                  Math.max(0.2, prod.yieldPercentage / 100);
                const discountedSell1Kg = prod.priceOneKg * 0.9;
                const netMarginAfterDiscount = Math.round(
                  ((discountedSell1Kg - effectiveCostPerKg) /
                    discountedSell1Kg) *
                    100
                );
                const lowMargin = netMarginAfterDiscount < 15;

                const suggested1Kg = Math.ceil(
                  effectiveCostPerKg / (1 - targetMarginPct / 100)
                );
                const suggestedHalfKg = Math.ceil(suggested1Kg * 0.53);

                return (
                  <tr
                    key={prod.id}
                    className={cn(
                      "transition-editorial",
                      lowMargin ? "bg-red-50/40" : "hover:bg-[#FBFBF9]"
                    )}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#141815]">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-[#5C635E]">
                        {prod.marathiName} •{" "}
                        <span className="font-tabular">
                          {prod.yieldPercentage}% yield
                        </span>{" "}
                        (Cost/prepped kg: {formatINR(effectiveCostPerKg)})
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={5}
                        value={prod.rawMandiCostPerKg}
                        onChange={(e) =>
                          updateProductAdminMeta(prod.id, {
                            rawMandiCostPerKg: Math.max(
                              5,
                              Number(e.target.value)
                            ),
                          })
                        }
                        className="font-tabular w-20 rounded border border-[#E7E5E0] bg-[#FFFFFF] px-2 py-1 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                      />
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={10}
                        value={prod.priceHalfKg}
                        onChange={(e) =>
                          updateProductAdminMeta(prod.id, {
                            priceHalfKg: Math.max(10, Number(e.target.value)),
                          })
                        }
                        className="font-tabular w-20 rounded border border-[#E7E5E0] bg-[#FFFFFF] px-2 py-1 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                      />
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={15}
                          value={prod.priceOneKg}
                          onChange={(e) =>
                            updateProductAdminMeta(prod.id, {
                              priceOneKg: Math.max(15, Number(e.target.value)),
                            })
                          }
                          className="font-tabular w-20 rounded border border-[#E7E5E0] bg-[#FFFFFF] px-2 py-1 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                        />
                        <button
                          type="button"
                          title={`Apply suggested ₹${suggestedHalfKg} / ₹${suggested1Kg}`}
                          onClick={() =>
                            updateProductAdminMeta(prod.id, {
                              priceHalfKg: suggestedHalfKg,
                              priceOneKg: suggested1Kg,
                            })
                          }
                          className="rounded border border-[#E7E5E0] bg-[#F3F2EE] p-1 text-[#143628] hover:bg-emerald-50"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "font-tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          lowMargin
                            ? "border border-red-200 bg-red-100 text-red-800"
                            : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                        )}
                      >
                        {lowMargin && <AlertTriangle className="h-3 w-3" />}
                        {netMarginAfterDiscount}%
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        value={prod.dailyPrepCapKg}
                        onChange={(e) =>
                          updateProductAdminMeta(prod.id, {
                            dailyPrepCapKg: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className="font-tabular w-16 rounded border border-[#E7E5E0] bg-[#FFFFFF] px-2 py-1 text-xs text-[#141815]"
                      />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateProductAdminMeta(prod.id, {
                            isAvailable: !prod.isAvailable,
                          })
                        }
                        className={cn(
                          "transition-editorial inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold",
                          prod.isAvailable
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border border-red-200 bg-red-600 text-white hover:bg-red-700"
                        )}
                      >
                        {prod.isAvailable ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>In Stock</span>
                          </>
                        ) : (
                          <span>Sold Out Today</span>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Subscription / Order Item Substitution + End-of-Day Spoilage Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Swap Item Panel */}
        <div className="lg:col-span-7 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#C2410C]" />
              <div>
                <h3 className="font-display text-sm font-semibold text-[#141815]">
                  Sold-Out Item Substitution (Swap Item)
                </h3>
                <p className="text-[11px] text-[#5C635E]">
                  Mark any item &ldquo;Sold Out Today&rdquo; above to swap
                  affected orders &amp; notify customers
                </p>
              </div>
            </div>
          </div>

          {affectedOrders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E7E5E0] bg-[#FBFBF9] py-8 text-center text-xs text-[#5C635E]">
              All active order &amp; subscription items are currently In Stock.
            </div>
          ) : (
            <div className="space-y-3">
              {affectedOrders.map((order) =>
                order.items
                  .filter((i) => soldOutIds.has(i.productId))
                  .map((item) => {
                    const key = `${order.id}-${item.productId}`;
                    const targetId =
                      swapChoices[key] ?? inStockAlternatives[0]?.id ?? "";
                    const targetProd = products.find((p) => p.id === targetId);
                    return (
                      <div
                        key={key}
                        className="flex flex-col gap-2.5 rounded-lg border border-amber-200 bg-amber-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="text-xs">
                          <div className="font-semibold text-[#141815]">
                            #{order.orderNumber} • {order.customerName}
                          </div>
                          <div className="text-[11px] text-red-700">
                            Sold out: {item.productName} ({item.marathiName})
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={targetId}
                            onChange={(e) =>
                              setSwapChoices((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            className="h-8 rounded border border-[#E7E5E0] bg-[#FFFFFF] px-2 text-xs text-[#141815]"
                          >
                            {inStockAlternatives.map((alt) => (
                              <option key={alt.id} value={alt.id}>
                                {alt.name} ({formatINR(alt.priceOneKg)}/kg)
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              if (!targetProd) return;
                              swapOrderProduct(
                                order.id,
                                item.productId,
                                targetProd.id
                              );
                            }}
                            className="h-8 rounded bg-[#143628] px-3 text-xs font-semibold text-white hover:bg-[#0f291e]"
                          >
                            Swap Item
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const cleaned = order.customerPhone.replace(
                                /\D/g,
                                ""
                              );
                              const phone =
                                cleaned.length === 10
                                  ? `91${cleaned}`
                                  : cleaned;
                              const msg = `Hi ${order.customerName}, ${item.productName} (${item.marathiName}) did not pass our morning quality check today. We have upgraded your order #${order.orderNumber} with fresh ${targetProd?.name ?? "produce"} at no extra cost!`;
                              window.open(
                                `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded bg-[#25D366] px-2.5 text-xs font-semibold text-white hover:bg-[#20bd5a]"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>Notify</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          )}
        </div>

        {/* End-of-Day Spoilage Log */}
        <div className="lg:col-span-5 rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Trash2 className="h-4 w-4 text-[#C2410C]" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#141815]">
                End-of-Day Spoilage Log (30s Nightly Close)
              </h3>
              <p className="text-[11px] text-[#5C635E]">
                Feeds true net profit &amp; shrinkage alerts in Analytics
              </p>
            </div>
          </div>

          <form onSubmit={handleLogSpoilage} className="flex gap-2">
            <select
              value={spoilageProductId}
              onChange={(e) => setSpoilageProductId(e.target.value)}
              className="flex-1 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={spoilageKg}
              onChange={(e) => setSpoilageKg(e.target.value)}
              placeholder="kg"
              className="font-tabular w-20 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815]"
            />
            <button
              type="submit"
              className="rounded-md bg-[#143628] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f291e]"
            >
              Log
            </button>
          </form>

          <div className="divide-y divide-[#E7E5E0] max-h-48 overflow-y-auto">
            {spoilageLogs.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between py-2 text-xs"
              >
                <div>
                  <span className="font-medium text-[#141815]">
                    {sp.productName}
                  </span>
                  <span className="ml-2 text-[11px] text-[#5C635E]">
                    {sp.loggedAt}
                  </span>
                </div>
                <span className="font-tabular font-semibold text-[#C2410C]">
                  {sp.spoiledKg} kg
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
