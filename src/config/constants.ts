import { Order } from "@/types";
import { formatWeight } from "@/lib/utils";

export const WHATSAPP_ORDER_NUMBER = "918446766766";

export function buildWhatsAppOrderUrl(
  order: Order,
  orderType: "Daily Order" | "Weekly Subscription" = "Daily Order"
): string {
  const slotLabel =
    order.deliverySlot === "MORNING" ? "Morning (7–9 AM)" : "Evening (6–8 PM)";
  const fulfillmentLabel =
    order.deliveryType === "HOME_DELIVERY"
      ? "Free Home Delivery"
      : "Pickup Point";
  const addressLabel =
    order.deliveryType === "HOME_DELIVERY"
      ? `${order.address.localityName} -> ${order.address.societyName} -> Flat ${order.address.flatNumber}`
      : `${order.address.localityName} -> ${order.address.pickupPointName}`;

  const itemLines = order.items
    .map(
      (i) =>
        `• ${i.productName} (${i.marathiName}) — ${formatWeight(i.weightKg)} × ${i.quantity} = ₹${i.unitPrice * i.quantity}`
    )
    .join("\n");

  const discountLine =
    order.discountAmount > 0
      ? `*Discount Applied:* -₹${order.discountAmount}\n`
      : "";

  const message = `🌿 *NEW ORDER — ZATPAT VEGGIES*
*Order ID:* #${order.orderNumber}
*Type:* ${orderType}
*Customer:* ${order.customerName} (+91 ${order.customerPhone})
*Fulfillment:* ${fulfillmentLabel}
*Address:* ${addressLabel}
*Slot:* ${order.deliveryDay} • ${slotLabel}

*Items:*
${itemLines}

*Subtotal:* ₹${order.subtotal}
${discountLine}*Total Payable:* ₹${order.total}
*Payment Mode:* ${order.isPaid ? "Online UPI" : "Pay on Delivery via Rider UPI QR"}`;

  return `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
}
