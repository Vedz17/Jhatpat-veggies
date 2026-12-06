"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ExternalLink,
  Lock,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { SERVICEABLE_LOCALITIES } from "@/data/seed";
import { buildWhatsAppOrderUrl } from "@/config/constants";
import { DeliveryDayFilter, DeliverySlot, Order } from "@/types";
import { cn, formatINR, formatWeight } from "@/lib/utils";

export function CartDrawer() {
  const {
    user,
    setIsAuthModalOpen,
    isCartOpen,
    setIsCartOpen,
    cart,
    products,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    evaluateDiscount,
    selectedLocalityId,
    setSelectedLocalityId,
    savedAddress,
    setSavedAddress,
    placeOrder,
    setIsOrdersOpen,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [deliveryDay, setDeliveryDay] = useState<DeliveryDayFilter>("TODAY");
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>("EVENING");
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const locality =
    SERVICEABLE_LOCALITIES.find((l) => l.id === selectedLocalityId) ??
    SERVICEABLE_LOCALITIES[0];

  const activeSocietyName = locality.societies.some(
    (s) => s.name === savedAddress.societyName
  )
    ? savedAddress.societyName
    : (locality.societies[0]?.name ?? "");

  const activePickupPointId = locality.pickupPoints.some(
    (p) => p.id === savedAddress.pickupPointId
  )
    ? savedAddress.pickupPointId
    : (locality.pickupPoints[0]?.id ?? "");

  if (!isCartOpen) return null;

  const isHomeDelivery = cartSubtotal >= 100;
  const discount = evaluateDiscount(cartSubtotal, appliedCoupon);
  const finalTotal = Math.max(0, cartSubtotal - discount.discountAmount);

  const selectedPickup =
    locality.pickupPoints.find((p) => p.id === activePickupPointId) ??
    locality.pickupPoints[0];

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedCoupon(couponInput.trim().toUpperCase());
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    // Require verified mobile login before booking / WhatsApp dispatch
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    if (
      isHomeDelivery &&
      (!activeSocietyName || !savedAddress.flatNumber.trim())
    ) {
      return;
    }
    if (!isHomeDelivery && !selectedPickup) return;

    const order = placeOrder({
      customerName: customerName.trim() || user.name || "Zatpat Customer",
      customerPhone: user.phone,
      deliveryType: isHomeDelivery ? "HOME_DELIVERY" : "PICKUP_POINT",
      address: isHomeDelivery
        ? {
            localityId: locality.id,
            localityName: locality.name,
            societyName: activeSocietyName,
            flatNumber: savedAddress.flatNumber.trim(),
          }
        : {
            localityId: locality.id,
            localityName: locality.name,
            pickupPointName: selectedPickup?.name,
            pickupLandmark: selectedPickup?.landmark,
          },
      deliveryDay,
      deliverySlot,
      couponCode: appliedCoupon,
      paymentChoice: "PAY_ON_DELIVERY_QR",
    });

    if (order) {
      setConfirmedOrder(order);
      setAppliedCoupon("");
      setCouponInput("");
      const waUrl = buildWhatsAppOrderUrl(order);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#141815]/45 backdrop-blur-[2px]">
      <div
        className="flex h-full w-full sm:w-[430px] flex-col border-l border-[#E7E5E0] bg-[#FBFBF9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E5E0] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#143628]" />
            <h2 className="font-display text-base font-semibold text-[#141815]">
              Your Basket
            </h2>
            <span className="font-tabular rounded-full bg-[#F3F2EE] px-2 py-0.5 text-[11px] font-medium text-[#5C635E]">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          <div className="flex items-center gap-2">
            {cart.length > 0 && !confirmedOrder && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    clearCart();
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3000);
                  }
                }}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium transition-editorial",
                  confirmClear
                    ? "bg-red-600 text-white"
                    : "text-[#5C635E] hover:bg-red-50 hover:text-red-700"
                )}
              >
                {confirmClear ? "Tap to Clear" : "Clear Cart"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setIsCartOpen(false);
              }}
              className="transition-editorial rounded-md p-1.5 text-[#5C635E] hover:bg-[#F3F2EE] hover:text-[#141815]"
              aria-label="Close basket"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {confirmedOrder ? (
            <div className="rounded-xl border border-emerald-200 bg-[#FFFFFF] p-6 text-center space-y-3 mt-4 shadow-sm">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
              <h3 className="font-display text-lg font-semibold text-[#141815]">
                Order Confirmed
              </h3>
              <p className="text-xs text-[#5C635E] leading-relaxed">
                Order{" "}
                <span className="font-tabular font-semibold text-[#141815]">
                  #{confirmedOrder.orderNumber}
                </span>{" "}
                saved to your account and sent to our Navi Mumbai kitchen.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <a
                  href={buildWhatsAppOrderUrl(confirmedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-editorial inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#20bd5a]"
                >
                  <span>Send Order on WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setIsCartOpen(false);
                    setIsOrdersOpen(true);
                  }}
                  className="transition-editorial w-full rounded-lg bg-[#143628] py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0f291e]"
                >
                  View Order Status
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setIsCartOpen(false);
                  }}
                  className="transition-editorial w-full rounded-lg border border-[#E7E5E0] bg-[#FFFFFF] py-2 text-xs font-medium text-[#141815] hover:border-[#C7C4BC]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingBag className="mx-auto h-8 w-8 text-[#C7C4BC]" />
              <p className="font-display text-sm font-medium text-[#141815]">
                Your basket is empty
              </p>
              <p className="text-xs text-[#5C635E]">
                Add fresh sorted or ready-to-cook veggies from the catalog.
              </p>
            </div>
          ) : (
            <>
              {/* Itemized List with 1-Click Remove */}
              <div className="divide-y divide-[#E7E5E0] rounded-xl border border-[#E7E5E0] bg-[#FFFFFF]">
                {cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  if (!prod) return null;
                  const unitPrice =
                    item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
                  return (
                    <div
                      key={`${item.productId}-${item.weightKg}`}
                      className="flex items-start gap-3 p-3"
                    >
                      <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E7E5E0] bg-[#F5F4F0]">
                        <Image
                          src={prod.imageUrl}
                          alt={prod.imageAlt}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-[#141815] leading-tight">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-[#143628]">
                              {prod.marathiName}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(item.productId, item.weightKg)
                            }
                            className="rounded p-1 text-[#5C635E] hover:bg-red-50 hover:text-red-600 transition-editorial"
                            aria-label={`Remove ${prod.name}`}
                            title="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-tabular rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-medium text-[#5C635E]">
                              {formatWeight(item.weightKg)}
                            </span>
                            <span className="font-tabular text-[11px] text-[#5C635E]">
                              {formatINR(unitPrice)}/pack
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <div className="inline-flex h-6 items-center rounded border border-[#E7E5E0] bg-[#FBFBF9]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQty(
                                    item.productId,
                                    item.weightKg,
                                    -1
                                  )
                                }
                                className="flex h-full w-6 items-center justify-center text-[#5C635E] hover:text-[#141815]"
                                aria-label="Decrease"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-tabular min-w-[18px] text-center text-[11px] font-medium text-[#141815]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQty(
                                    item.productId,
                                    item.weightKg,
                                    1
                                  )
                                }
                                className="flex h-full w-6 items-center justify-center text-[#5C635E] hover:text-[#141815]"
                                aria-label="Increase"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-tabular text-xs font-semibold text-[#141815]">
                              {formatINR(unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Smart Discount Engine UI */}
              <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[#141815]">
                    <Tag className="h-3.5 w-3.5 text-[#C86D3B]" />
                    Smart Discount Engine
                  </span>
                  <span className="text-[10px] text-[#5C635E]">
                    Best single offer applied
                  </span>
                </div>

                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (try FRESH50, ZATPAT15)"
                    className="flex-1 rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-1.5 text-xs text-[#141815] placeholder:text-[#5C635E]/70 focus:border-[#143628] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="transition-editorial rounded-md border border-[#E7E5E0] bg-[#F3F2EE] px-3 py-1.5 text-xs font-medium text-[#141815] hover:border-[#C7C4BC]"
                  >
                    Apply
                  </button>
                </form>

                {discount.couponError && (
                  <p className="text-[11px] text-[#C86D3B]">
                    {discount.couponError}
                  </p>
                )}

                {discount.discountAmount > 0 ? (
                  <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-[#143628]">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                      {discount.appliedLabel}
                    </span>
                    <span className="font-tabular font-semibold text-emerald-700">
                      −{formatINR(discount.discountAmount)}
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#5C635E]">
                    Add{" "}
                    <span className="font-tabular font-medium text-[#141815]">
                      {formatINR(Math.max(1, 201 - cartSubtotal))}
                    </span>{" "}
                    more for automatic{" "}
                    <strong className="text-[#141815]">10% OFF</strong>.
                  </p>
                )}
              </div>

              {/* Conditional Fulfillment & Cascading Address Selector */}
              <div className="rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#141815]">
                    {isHomeDelivery ? (
                      <Truck className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-[#C86D3B]" />
                    )}
                    Fulfillment &amp; Address
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-medium",
                      isHomeDelivery
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-amber-50 text-amber-900 border border-amber-200"
                    )}
                  >
                    {isHomeDelivery ? "Free Home Delivery" : "Pickup Point Only"}
                  </span>
                </div>

                {!isHomeDelivery && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900">
                    Orders under <strong>₹100</strong> are fulfilled via Pickup
                    Points. Add{" "}
                    <strong className="font-tabular">
                      {formatINR(100 - cartSubtotal)}
                    </strong>{" "}
                    more for free doorstep delivery.
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#5C635E]">
                    1. Select Locality / Area
                  </label>
                  <select
                    value={selectedLocalityId}
                    onChange={(e) => setSelectedLocalityId(e.target.value)}
                    className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                  >
                    {SERVICEABLE_LOCALITIES.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} — {loc.city}
                      </option>
                    ))}
                  </select>
                </div>

                {isHomeDelivery ? (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[#5C635E]">
                        2. Select Society / Building
                      </label>
                      <select
                        value={activeSocietyName}
                        onChange={(e) =>
                          setSavedAddress((prev) => ({
                            ...prev,
                            societyName: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                      >
                        {locality.societies.map((soc) => (
                          <option key={soc.id} value={soc.name}>
                            {soc.name} ({soc.sector})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#5C635E]">
                          3. Flat / Wing No.
                        </label>
                        <input
                          type="text"
                          value={savedAddress.flatNumber}
                          onChange={(e) =>
                            setSavedAddress((prev) => ({
                              ...prev,
                              flatNumber: e.target.value,
                            }))
                          }
                          placeholder="e.g. B-402"
                          className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#5C635E]">
                          Your Name
                        </label>
                        <input
                          type="text"
                          value={customerName || user?.name || ""}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Priya Sharma"
                          className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#5C635E]">
                      2. Select Nearest Pickup Point
                    </label>
                    <select
                      value={activePickupPointId}
                      onChange={(e) =>
                        setSavedAddress((prev) => ({
                          ...prev,
                          pickupPointId: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-2 text-xs text-[#141815] focus:border-[#143628] focus:outline-none"
                    >
                      {locality.pickupPoints.map((pp) => (
                        <option key={pp.id} value={pp.id}>
                          {pp.name} — {pp.landmark}
                        </option>
                      ))}
                    </select>
                    {selectedPickup && (
                      <p className="text-[11px] text-[#5C635E] pt-0.5">
                        Pickup window: {selectedPickup.timings}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#5C635E]">
                      Day
                    </label>
                    <select
                      value={deliveryDay}
                      onChange={(e) =>
                        setDeliveryDay(e.target.value as DeliveryDayFilter)
                      }
                      className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-1.5 text-xs text-[#141815]"
                    >
                      <option value="TODAY">Today</option>
                      <option value="TOMORROW">Tomorrow</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#5C635E]">
                      Slot
                    </label>
                    <select
                      value={deliverySlot}
                      onChange={(e) =>
                        setDeliverySlot(e.target.value as DeliverySlot)
                      }
                      className="w-full rounded-md border border-[#E7E5E0] bg-[#FBFBF9] px-2.5 py-1.5 text-xs text-[#141815]"
                    >
                      <option value="MORNING">Morning (7–9 AM)</option>
                      <option value="EVENING">Evening (6–8 PM)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Pay on Delivery Notice */}
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E7E5E0] bg-[#F3F2EE] p-3 text-xs">
                <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#143628]" />
                <div>
                  <div className="font-medium text-[#141815]">
                    Pay on Delivery / Pickup via Rider UPI QR
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#5C635E]">
                    Order summary will also open in WhatsApp for instant dispatch
                    confirmation.
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Summary */}
        {cart.length > 0 && !confirmedOrder && (
          <div className="border-t border-[#E7E5E0] bg-[#FFFFFF] p-5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5C635E]">
                <span>Subtotal</span>
                <span className="font-tabular">{formatINR(cartSubtotal)}</span>
              </div>
              {discount.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{discount.appliedLabel}</span>
                  <span className="font-tabular">
                    −{formatINR(discount.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#5C635E]">
                <span>Delivery</span>
                <span className="font-tabular text-emerald-700">
                  {isHomeDelivery ? "FREE" : "Pickup Point"}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E7E5E0] pt-2 text-sm font-semibold text-[#141815]">
                <span>Total Payable</span>
                <span className="font-tabular">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="transition-editorial flex w-full items-center justify-center gap-2 rounded-lg bg-[#143628] py-3 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e]"
            >
              {!user && <Lock className="h-3.5 w-3.5 text-[#F59E0B]" />}
              <span>
                {user
                  ? `Confirm Order & Send to WhatsApp • ${formatINR(finalTotal)}`
                  : `Verify Mobile to Confirm Order • ${formatINR(finalTotal)}`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
