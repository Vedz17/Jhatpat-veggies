"use client";

import React from "react";
import { CheckCircle2, Droplets, Leaf, Sparkles, Truck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/utils";

export function HeroStrip() {
  const { cartSubtotal, mandiUpdatedAt } = useStore();

  const deliveryUnlocked = cartSubtotal >= 100;
  const discountUnlocked = cartSubtotal > 200;

  const progressPercent = Math.min(100, Math.round((cartSubtotal / 200) * 100));

  let statusMessage: React.ReactNode;
  if (cartSubtotal < 100) {
    const remaining = 100 - cartSubtotal;
    statusMessage = (
      <span>
        Add{" "}
        <strong className="font-tabular font-semibold text-[#FFFFFF]">
          {formatINR(remaining)}
        </strong>{" "}
        more for{" "}
        <span className="font-semibold text-[#F59E0B]">
          Free Doorstep Delivery
        </span>{" "}
        (or use Pickup Point)
      </span>
    );
  } else if (cartSubtotal <= 200) {
    const remaining = 201 - cartSubtotal;
    statusMessage = (
      <span>
        <span className="font-semibold text-emerald-300">
          Free Delivery unlocked!
        </span>{" "}
        Add{" "}
        <strong className="font-tabular font-semibold text-[#FFFFFF]">
          {formatINR(remaining)}
        </strong>{" "}
        more for{" "}
        <span className="font-semibold text-[#F59E0B]">10% OFF</span>
      </span>
    );
  } else {
    statusMessage = (
      <span className="font-semibold text-emerald-300">
        10% Cart Discount Applied • Free Doorstep Delivery Active
      </span>
    );
  }

  return (
    <section className="border-b border-[#143628] bg-[#143628] text-[#FBFBF9]">
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left: Botanical Editorial Headline + Trust Pills */}
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#FBFBF9]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              <span>Harvested 5:00 AM • Prepped Fresh in Navi Mumbai</span>
              <span className="text-white/40">•</span>
              <span className="text-[#F59E0B]">{mandiUpdatedAt}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-[30px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#FBFBF9] max-w-2xl">
              Farm-sorted, precision-chopped vegetables. Ready for your kadhai.
            </h1>

            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-medium text-[#FBFBF9]/90">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 border border-white/10">
                <Leaf className="h-3 w-3 text-[#F59E0B]" />
                Zero Preservatives
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 border border-white/10">
                <Droplets className="h-3 w-3 text-emerald-300" />
                Triple RO-Washed
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 border border-white/10">
                <Truck className="h-3 w-3 text-[#F59E0B]" />
                Free Delivery ≥ ₹100
              </span>
            </div>
          </div>

          {/* Right: Dynamic Cart Incentive Progress Widget */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[#FBFBF9]">
                  {discountUnlocked ? (
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                  ) : deliveryUnlocked ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Truck className="h-3.5 w-3.5 text-[#F59E0B]" />
                  )}
                  <span>Cart Incentive Tracker</span>
                </div>
                <span className="font-tabular text-[11px] font-semibold text-[#F59E0B]">
                  {formatINR(cartSubtotal)} / ₹200
                </span>
              </div>

              {/* Progress Track */}
              <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="transition-editorial h-full rounded-full bg-[#F59E0B]"
                  style={{ width: `${progressPercent}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 left-1/2 w-px bg-[#143628]"
                  title="₹100 Free Delivery Threshold"
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] font-tabular text-[#FBFBF9]/75">
                <span>₹0</span>
                <span
                  className={
                    deliveryUnlocked ? "text-emerald-300 font-semibold" : ""
                  }
                >
                  ₹100 Free Delivery
                </span>
                <span
                  className={
                    discountUnlocked ? "text-[#F59E0B] font-semibold" : ""
                  }
                >
                  ₹200+ (10% OFF)
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#FBFBF9]/90">
                {statusMessage}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
