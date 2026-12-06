export type ProductCategory = "CHOPPED_SORTED" | "READY_TO_COOK";

export type PackWeight = 0.5 | 1.0;

export type DeliverySlot = "MORNING" | "EVENING";

export type DeliveryDayFilter = "TODAY" | "TOMORROW";

export type DeliveryType = "HOME_DELIVERY" | "PICKUP_POINT";

export type OpsStatus =
  | "CONFIRMED"
  | "PACKED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export interface AuthUser {
  phone: string;
  name: string;
  verifiedAt: string;
}

export interface VideoGuide {
  title: string;
  duration: string;
  subtitle: string;
  steps: string[];
}

export interface Product {
  id: string;
  name: string;
  marathiName: string;
  marathiTranslit: string;
  category: ProductCategory;
  prepSpec: string;
  harvestNote: string;
  priceHalfKg: number;
  priceOneKg: number;
  mrpHalfKg: number;
  mrpOneKg: number;
  imageUrl: string;
  imageAlt: string;
  farmToTable: VideoGuide;
  howToCook: VideoGuide;
  isAvailable: boolean;
  yieldPercentage: number;
  rawMandiCostPerKg: number;
  dailyPrepCapKg: number;
}

export type AdminModule =
  | "PURCHASE"
  | "PACKAGING"
  | "DELIVERY"
  | "ANALYTICS"
  | "RATES_STOCK"
  | "ACCESS_CONTROL";

export type StaffRolePreset =
  | "Purchase Manager"
  | "Packaging Lead"
  | "Delivery Rider"
  | "Operations Analyst"
  | "Custom";

export interface StaffAccess {
  id: string;
  name: string;
  mobile: string;
  role: StaffRolePreset;
  pin: string;
  allowedModules: AdminModule[];
  status: "ACTIVE" | "REVOKED";
  tokenVersion: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface SpoilageEntry {
  id: string;
  productId: string;
  productName: string;
  spoiledKg: number;
  loggedAt: string;
}

export interface CartItem {
  productId: string;
  weightKg: PackWeight;
  quantity: number;
}

export interface Society {
  id: string;
  name: string;
  sector: string;
}

export interface PickupPoint {
  id: string;
  name: string;
  landmark: string;
  timings: string;
}

export interface ServiceableLocality {
  id: string;
  name: string;
  city: string;
  societies: Society[];
  pickupPoints: PickupPoint[];
}

export interface CouponRule {
  code: string;
  description: string;
  type: "FLAT" | "PERCENT";
  value: number;
  maxDiscount?: number;
  minSubtotal: number;
}

export interface DiscountEvaluation {
  appliedType: "CART_10" | "COUPON" | "LOYALTY" | "NONE";
  appliedLabel: string;
  discountAmount: number;
  couponError?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  marathiName: string;
  category: ProductCategory;
  weightKg: PackWeight;
  quantity: number;
  unitPrice: number;
}

export interface AddressSnapshot {
  localityId: string;
  localityName: string;
  societyName?: string;
  flatNumber?: string;
  pickupPointName?: string;
  pickupLandmark?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  discountLabel: string;
  total: number;
  deliveryType: DeliveryType;
  address: AddressSnapshot;
  deliveryDay: DeliveryDayFilter;
  deliverySlot: DeliverySlot;
  paymentLabel: string;
  isPaid: boolean;
  opsStatus: OpsStatus;
  createdAt: string;
  isSubscriptionDrop?: boolean;
}

export interface PlannerSlotItem {
  productId: string;
  weightKg: PackWeight;
  quantity: number;
}

export type WeeklyPlan = Record<
  DayOfWeek,
  Record<DeliverySlot, PlannerSlotItem[]>
>;
