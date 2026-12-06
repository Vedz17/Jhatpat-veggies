"use client";

import React, { useState } from "react";
import { MapPin, PackageCheck, RotateCcw, Truck, X, XCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { cn, formatINR, formatWeight } from "@/lib/utils";

export function OrdersDrawer() {
  const { isOrdersOpen, setIsOrdersOpen, orders, cancelOrder, reorder } =
    useStore();
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  if (!isOrdersOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141815]/45 backdrop-blur-[2px]"
      onClick={() => setIsOrdersOpen(false)}
    >
      <div
        className="flex h-full w-full sm:w-[430px] flex-col border-l border-[#E7E5E0] bg-[#FBFBF9]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7E5E0] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#143628]" />
            <h2 className="font-display text-base font-semibold text-[#141815]">
              Orders &amp; Live Dispatch
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOrdersOpen(false)}
            className="transition-editorial rounded-md p-1.5 text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {orders.map((order) => {
            const canCancel =
              order.opsStatus === "CONFIRMED" || order.opsStatus === "PACKED";
            const isCancelled = order.opsStatus === "CANCELLED";

            return (
              <div
                key={order.id}
                className={cn(
                  "rounded-xl border bg-[#FFFFFF] p-4 space-y-2.5",
                  isCancelled ? "border-red-200 opacity-85" : "border-[#E7E5E0]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-tabular text-xs font-semibold text-[#141815]">
                    #{order.orderNumber}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                      order.opsStatus === "DELIVERED"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : order.opsStatus === "CANCELLED"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : order.opsStatus === "PACKED"
                        ? "bg-[#F3F2EE] text-[#141815]"
                        : "bg-amber-50 text-amber-900 border border-amber-200"
                    )}
                  >
                    {order.opsStatus.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="text-[11px] text-[#5C635E] flex items-center gap-1.5">
                  {order.deliveryType === "HOME_DELIVERY" ? (
                    <Truck className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 text-[#C86D3B]" />
                  )}
                  <span>
                    {order.deliveryType === "HOME_DELIVERY"
                      ? `${order.address.societyName}, ${order.address.flatNumber}`
                      : `Pickup: ${order.address.pickupPointName}`}
                  </span>
                </div>

                <div className="space-y-1 border-t border-[#E7E5E0] pt-2">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-xs text-[#141815]"
                    >
                      <span>
                        {item.productName}{" "}
                        <span className="text-[#143628]">
                          ({item.marathiName})
                        </span>{" "}
                        <span className="font-tabular text-[#5C635E]">
                          · {formatWeight(item.weightKg)} × {item.quantity}
                        </span>
                      </span>
                      <span className="font-tabular">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#E7E5E0] pt-2 text-xs">
                  <span className="text-[11px] text-[#5C635E]">
                    {order.deliveryDay} •{" "}
                    {order.deliverySlot === "MORNING" ? "7–9 AM" : "6–8 PM"}
                  </span>
                  <span className="font-tabular font-semibold text-[#141815]">
                    {formatINR(order.total)}
                  </span>
                </div>

                {/* Action Row: Reorder & Cancel Order */}
                <div className="flex items-center justify-between gap-2 border-t border-[#E7E5E0] pt-2.5">
                  <button
                    type="button"
                    onClick={() => reorder(order)}
                    className="transition-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-1.5 text-[11px] font-medium text-[#141815] hover:border-[#143628]"
                  >
                    <RotateCcw className="h-3 w-3 text-[#143628]" />
                    <span>Reorder</span>
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmCancelId === order.id) {
                          cancelOrder(order.id);
                          setConfirmCancelId(null);
                        } else {
                          setConfirmCancelId(order.id);
                          setTimeout(() => setConfirmCancelId(null), 3500);
                        }
                      }}
                      className={cn(
                        "transition-editorial inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[11px] font-medium",
                        confirmCancelId === order.id
                          ? "bg-red-600 text-white"
                          : "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      )}
                    >
                      <XCircle className="h-3 w-3" />
                      <span>
                        {confirmCancelId === order.id
                          ? "Confirm Cancel?"
                          : "Cancel Order"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
