"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Minus, Play, Plus } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { PackWeight, Product } from "@/types";
import { cn, formatINR } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  onOpenVideo: (product: Product, mode: "FARM_TO_TABLE" | "HOW_TO_COOK") => void;
}

export function ProductCard({ product, onOpenVideo }: ProductCardProps) {
  const { addToCart, updateCartQty, getCartQty } = useStore();
  const [selectedWeight, setSelectedWeight] = useState<PackWeight>(0.5);

  const currentPrice =
    selectedWeight === 0.5 ? product.priceHalfKg : product.priceOneKg;
  const currentMrp =
    selectedWeight === 0.5 ? product.mrpHalfKg : product.mrpOneKg;
  const qty = getCartQty(product.id, selectedWeight);
  const savingsPct = Math.round(
    ((currentMrp - currentPrice) / currentMrp) * 100
  );

  return (
    <article className="transition-editorial group flex flex-col overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] hover:border-emerald-800/30 hover:shadow-lg">
      {/* 1. Full-Bleed 4:3 Ultra-HD Food Photography */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F4F0]">
        <Image
          src={product.imageUrl}
          alt={product.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span
          className={cn(
            "absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight shadow-xs backdrop-blur-xs",
            product.category === "READY_TO_COOK"
              ? "border-amber-200 bg-amber-50/95 text-amber-900"
              : "border-emerald-200 bg-emerald-50/95 text-emerald-800"
          )}
        >
          {product.category === "READY_TO_COOK"
            ? "Ready to Cook"
            : "Chopped & Sorted"}
        </span>

        {savingsPct > 0 && (
          <span className="font-tabular absolute right-3 top-3 rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-xs">
            {savingsPct}% OFF
          </span>
        )}
      </div>

      {/* 2. Dual Video Action Strip */}
      <div className="grid grid-cols-2 divide-x divide-[#E7E5E0] border-y border-[#E7E5E0] bg-[#FBFBF9]">
        <button
          type="button"
          onClick={() => onOpenVideo(product, "FARM_TO_TABLE")}
          className="transition-editorial flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
        >
          <Play className="h-3 w-3 fill-current text-[#2D6A4F]" />
          <span>Farm to Table</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenVideo(product, "HOW_TO_COOK")}
          className="transition-editorial flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
        >
          <Play className="h-3 w-3 fill-current text-[#C86D3B]" />
          <span>How to Cook</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3.5">
        {/* 3. Bilingual Title (English + Marathi) & Prep Spec */}
        <div>
          <h3 className="font-display text-[15px] font-semibold leading-snug text-[#141815]">
            {product.name}
          </h3>
          <div className="mt-0.5 text-xs font-medium text-[#143628]">
            {product.marathiName}{" "}
            <span className="font-normal text-[#5C635E]">
              ({product.marathiTranslit})
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-[#5C635E]">
            {product.prepSpec}
          </p>
        </div>

        <div className="space-y-3">
          {/* 4. Pack Size Segmented Pill */}
          <div className="grid grid-cols-2 rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
            {([0.5, 1.0] as PackWeight[]).map((weight) => {
              const active = selectedWeight === weight;
              return (
                <button
                  key={weight}
                  type="button"
                  onClick={() => setSelectedWeight(weight)}
                  className={cn(
                    "transition-editorial font-tabular rounded-[5px] py-1.5 text-xs font-medium",
                    active
                      ? "bg-[#143628] text-[#FFFFFF]"
                      : "text-[#5C635E] hover:text-[#141815]"
                  )}
                >
                  {weight === 0.5 ? "0.5 kg" : "1 kg"}
                </button>
              );
            })}
          </div>

          {/* 5. Price & Add Action Footer */}
          <div className="flex items-center justify-between pt-0.5">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-tabular text-lg font-semibold text-[#141815]">
                  {formatINR(currentPrice)}
                </span>
                <span className="font-tabular text-xs text-[#5C635E] line-through">
                  {formatINR(currentMrp)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>{product.harvestNote}</span>
              </div>
            </div>

            {qty === 0 ? (
              <button
                type="button"
                onClick={() => addToCart(product.id, selectedWeight)}
                className="transition-editorial inline-flex h-9 items-center gap-1 rounded-md bg-[#143628] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#0f291e]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            ) : (
              <div className="inline-flex h-9 items-center rounded-md border border-[#143628] bg-[#143628] text-[#FFFFFF]">
                <button
                  type="button"
                  onClick={() => updateCartQty(product.id, selectedWeight, -1)}
                  className="transition-editorial flex h-full w-8 items-center justify-center hover:bg-[#0f291e] rounded-l-md"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-tabular min-w-[24px] text-center text-xs font-semibold">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => updateCartQty(product.id, selectedWeight, 1)}
                  className="transition-editorial flex h-full w-8 items-center justify-center hover:bg-[#0f291e] rounded-r-md"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
