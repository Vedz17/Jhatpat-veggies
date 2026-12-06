"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Product, ProductCategory } from "@/types";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { HeroStrip } from "@/components/HeroStrip";
import { ProductCard } from "@/components/ProductCard";
import { VideoModal } from "@/components/VideoModal";
import { CartDrawer } from "@/components/CartDrawer";
import { OrdersDrawer } from "@/components/OrdersDrawer";

type CategoryTab = "ALL" | ProductCategory;

export default function StorefrontPage() {
  const { products } = useStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<CategoryTab>("ALL");
  const [videoState, setVideoState] = useState<{
    product: Product | null;
    mode: "FARM_TO_TABLE" | "HOW_TO_COOK" | null;
  }>({ product: null, mode: null });

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesTab = activeTab === "ALL" || p.category === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.marathiName.toLowerCase().includes(q) ||
        p.marathiTranslit.toLowerCase().includes(q) ||
        p.prepSpec.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, activeTab]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF9]">
      <Navbar />
      <HeroStrip />

      {/* Sticky Filter & Search Bar */}
      <div className="sticky top-16 z-30 border-b border-[#E7E5E0] bg-[#FBFBF9]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          {/* Left: Minimal Search */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C635E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bhindi, methi, bharli vangi..."
              className="transition-editorial h-9 w-full rounded-md border border-[#E7E5E0] bg-[#FFFFFF] pl-9 pr-8 text-xs text-[#141815] placeholder:text-[#5C635E]/75 focus:border-[#1B4332] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C635E] hover:text-[#141815]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Right: Segmented Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-md border border-[#E7E5E0] bg-[#F3F2EE] p-0.5">
            {(
              [
                { id: "ALL", label: "All Products" },
                { id: "CHOPPED_SORTED", label: "Chopped, Cut & Sorted" },
                { id: "READY_TO_COOK", label: "Ready to Cook" },
              ] as { id: CategoryTab; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "transition-editorial shrink-0 rounded-[5px] px-3 py-1.5 text-xs font-medium",
                    active
                      ? "bg-[#1B4332] text-[#FFFFFF]"
                      : "text-[#5C635E] hover:text-[#141815]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Product Grid */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between">
          <p className="text-xs text-[#5C635E]">
            Showing{" "}
            <span className="font-tabular font-medium text-[#141815]">
              {filteredProducts.length}
            </span>{" "}
            morning-prepped items
          </p>
          <Link
            href="/planner"
            className="transition-editorial inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332] hover:underline"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Save 15% with 7-Day Weekly Planner</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] py-16 text-center space-y-2">
            <p className="font-display text-sm font-medium text-[#141815]">
              No matching vegetables found
            </p>
            <p className="text-xs text-[#5C635E]">
              Try clearing your search or switching back to All Products.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveTab("ALL");
              }}
              className="mt-2 rounded-md border border-[#E7E5E0] bg-[#F3F2EE] px-3.5 py-1.5 text-xs font-medium text-[#141815]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpenVideo={(p, mode) =>
                  setVideoState({ product: p, mode })
                }
              />
            ))}
          </div>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[#E7E5E0] bg-[#FFFFFF] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 text-xs text-[#5C635E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-[#141815]">
              Zatpat Veggies
            </span>
            <span>•</span>
            <span>Hyperlocal Morning-Prepped Produce</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/planner" className="hover:text-[#141815]">
              Weekly Meal Planner
            </Link>
            <span>WhatsApp Support: +91 84467 66766</span>
          </div>
        </div>
      </footer>

      <VideoModal
        product={videoState.product}
        mode={videoState.mode}
        onClose={() => setVideoState({ product: null, mode: null })}
      />
      <CartDrawer />
      <OrdersDrawer />
    </div>
  );
}
