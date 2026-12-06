"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Pause, Play, Sprout, UtensilsCrossed, X } from "lucide-react";
import { Product } from "@/types";

interface VideoModalProps {
  product: Product | null;
  mode: "FARM_TO_TABLE" | "HOW_TO_COOK" | null;
  onClose: () => void;
}

export function VideoModal({ product, mode, onClose }: VideoModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    if (!isPlaying || !product || !mode) return;
    const timer = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 350);
    return () => clearInterval(timer);
  }, [isPlaying, product, mode]);

  if (!product || !mode) return null;

  const guide =
    mode === "FARM_TO_TABLE" ? product.farmToTable : product.howToCook;
  const isFarm = mode === "FARM_TO_TABLE";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {isFarm ? (
              <Sprout className="h-4 w-4 text-[#2D6A4F]" />
            ) : (
              <UtensilsCrossed className="h-4 w-4 text-[#C86D3B]" />
            )}
            <span className="text-xs font-medium uppercase tracking-wider text-[#5C635E]">
              {isFarm ? "Farm to Table" : "How to Cook"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="transition-editorial rounded-md p-1 text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
            aria-label="Close video modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean Video Viewport with HD Food Photography */}
        <div className="relative aspect-video bg-[#141815] overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.imageAlt}
            fill
            sizes="512px"
            className="object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141815]/85 via-[#141815]/25 to-transparent" />

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="transition-editorial absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFFFFF]/95 text-[#141815] hover:scale-105 shadow-md"
            aria-label={isPlaying ? "Pause preview" : "Play preview"}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 ml-0.5" />
            )}
          </button>

          <div className="absolute inset-x-0 bottom-0 p-4">
            <div className="flex items-center justify-between text-[11px] font-tabular text-[#FFFFFF]/95 mb-1.5">
              <span>
                {product.name} ({product.marathiName})
              </span>
              <span>{guide.duration}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full bg-[#F59E0B] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Title & Steps */}
        <div className="p-5 space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#141815]">
              {guide.title}
            </h3>
            <p className="mt-0.5 text-xs text-[#5C635E]">{guide.subtitle}</p>
          </div>

          <div className="space-y-2 rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] p-3.5">
            {guide.steps.map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-[#141815]"
              >
                <span className="font-tabular mt-0.5 text-[10px] font-semibold text-[#2D6A4F]">
                  0{i + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
