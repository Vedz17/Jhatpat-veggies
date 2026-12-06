"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  COUPONS,
  EMPTY_WEEKLY_PLAN,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  SERVICEABLE_LOCALITIES,
} from "@/data/seed";
import {
  AddressSnapshot,
  AuthUser,
  CartItem,
  DayOfWeek,
  DeliveryDayFilter,
  DeliverySlot,
  DeliveryType,
  DiscountEvaluation,
  OpsStatus,
  Order,
  OrderItem,
  PackWeight,
  Product,
  SpoilageEntry,
  WeeklyPlan,
} from "@/types";

interface SavedAddressState {
  localityId: string;
  societyName: string;
  flatNumber: string;
  pickupPointId: string;
}

interface PersistedUserState {
  cart: CartItem[];
  orders: Order[];
  weeklyPlan: WeeklyPlan;
  subscriptionActive: boolean;
  savedAddress: SavedAddressState;
}

interface PlaceOrderPayload {
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  address: AddressSnapshot;
  deliveryDay: DeliveryDayFilter;
  deliverySlot: DeliverySlot;
  couponCode?: string;
  paymentChoice: "PAY_ON_DELIVERY_QR" | "MARK_PAID_ONLINE";
}

interface StoreContextValue {
  user: AuthUser | null;
  isAuthLoading: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  completeLogin: (user: AuthUser) => void;
  logout: () => Promise<void>;
  products: Product[];
  updateProductPrices: (
    productId: string,
    priceHalfKg: number,
    priceOneKg: number
  ) => void;
  updateProductAdminMeta: (
    productId: string,
    patch: Partial<
      Pick<
        Product,
        | "priceHalfKg"
        | "priceOneKg"
        | "rawMandiCostPerKg"
        | "isAvailable"
        | "dailyPrepCapKg"
      >
    >
  ) => void;
  swapOrderProduct: (
    orderId: string,
    oldProductId: string,
    newProductId: string
  ) => void;
  spoilageLogs: SpoilageEntry[];
  logSpoilage: (productId: string, spoiledKg: number) => void;
  cart: CartItem[];
  addToCart: (productId: string, weightKg: PackWeight) => void;
  updateCartQty: (
    productId: string,
    weightKg: PackWeight,
    delta: number
  ) => void;
  removeFromCart: (productId: string, weightKg: PackWeight) => void;
  getCartQty: (productId: string, weightKg: PackWeight) => number;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  completedOrdersCount: number;
  evaluateDiscount: (
    subtotal: number,
    couponCode?: string
  ) => DiscountEvaluation;
  selectedLocalityId: string;
  setSelectedLocalityId: (id: string) => void;
  savedAddress: SavedAddressState;
  setSavedAddress: React.Dispatch<React.SetStateAction<SavedAddressState>>;
  orders: Order[];
  placeOrder: (payload: PlaceOrderPayload) => Order | null;
  cancelOrder: (orderId: string) => void;
  reorder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: OpsStatus) => void;
  weeklyPlan: WeeklyPlan;
  addPlannerItem: (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight
  ) => void;
  updatePlannerItemQty: (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight,
    delta: number
  ) => void;
  removePlannerItem: (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight
  ) => void;
  autoFillBalancedWeek: () => void;
  copyMondayToAll: () => void;
  clearPlanner: () => void;
  activateWeeklySubscription: (
    localityId: string,
    societyName: string,
    flatNumber: string
  ) => Order | null;
  subscriptionActive: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isOrdersOpen: boolean;
  setIsOrdersOpen: (open: boolean) => void;
  mandiUpdatedAt: string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const GUEST_CART_KEY = "zv_guest_cart_v1";
const USER_KEY_PREFIX = "zv_user_data_";

const DEFAULT_ADDRESS: SavedAddressState = {
  localityId: SERVICEABLE_LOCALITIES[0].id,
  societyName: SERVICEABLE_LOCALITIES[0].societies[0].name,
  flatNumber: "B-402",
  pickupPointId: SERVICEABLE_LOCALITIES[0].pickupPoints[0].id,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [savedAddress, setSavedAddress] =
    useState<SavedAddressState>(DEFAULT_ADDRESS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>(EMPTY_WEEKLY_PLAN);
  const [subscriptionActive, setSubscriptionActive] = useState<boolean>(false);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState<boolean>(false);
  const [mandiUpdatedAt, setMandiUpdatedAt] = useState<string>("Updated 6:30 AM");
  const [spoilageLogs, setSpoilageLogs] = useState<SpoilageEntry[]>([
    {
      id: "sp-1",
      productId: "methi-sorted",
      productName: "Sorted Fenugreek Leaves",
      spoiledKg: 0.8,
      loggedAt: "Yesterday 9:30 PM",
    },
    {
      id: "sp-2",
      productId: "cauliflower-florets",
      productName: "Cauliflower Florets",
      spoiledKg: 1.2,
      loggedAt: "Yesterday 9:30 PM",
    },
  ]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const loadUserFromStorage = useCallback((phone: string) => {
    try {
      const raw = localStorage.getItem(`${USER_KEY_PREFIX}${phone}`);
      if (raw) {
        const parsed: PersistedUserState = JSON.parse(raw);
        setCart(parsed.cart ?? []);
        setOrders(parsed.orders ?? INITIAL_ORDERS);
        setWeeklyPlan(parsed.weeklyPlan ?? EMPTY_WEEKLY_PLAN);
        setSubscriptionActive(Boolean(parsed.subscriptionActive));
        setSavedAddress(parsed.savedAddress ?? DEFAULT_ADDRESS);
        return;
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  // 1. Hydrate session cookie + guest or user state on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (data?.user?.phone) {
          setUser(data.user);
          loadUserFromStorage(data.user.phone);
        } else {
          const guestRaw = localStorage.getItem(GUEST_CART_KEY);
          if (guestRaw) {
            setCart(JSON.parse(guestRaw));
          } else {
            setCart([
              { productId: "methi-sorted", weightKg: 0.5, quantity: 1 },
              { productId: "bhindi-chopped", weightKg: 0.5, quantity: 1 },
            ]);
          }
        }
      } catch {
        // fallback gracefully
      } finally {
        if (active) {
          setIsAuthLoading(false);
          setHydrated(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadUserFromStorage]);

  // 2. Persist state to localStorage whenever it changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (user?.phone) {
        const payload: PersistedUserState = {
          cart,
          orders,
          weeklyPlan,
          subscriptionActive,
          savedAddress,
        };
        localStorage.setItem(
          `${USER_KEY_PREFIX}${user.phone}`,
          JSON.stringify(payload)
        );
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [
    hydrated,
    user,
    cart,
    orders,
    weeklyPlan,
    subscriptionActive,
    savedAddress,
  ]);

  // 3. Real-time Cross-Tab Synchronization
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      if (user?.phone && e.key === `${USER_KEY_PREFIX}${user.phone}`) {
        try {
          const parsed: PersistedUserState = JSON.parse(e.newValue);
          setCart(parsed.cart ?? []);
          setOrders(parsed.orders ?? INITIAL_ORDERS);
          setWeeklyPlan(parsed.weeklyPlan ?? EMPTY_WEEKLY_PLAN);
          setSubscriptionActive(Boolean(parsed.subscriptionActive));
          setSavedAddress(parsed.savedAddress ?? DEFAULT_ADDRESS);
        } catch {
          // ignore
        }
      } else if (!user && e.key === GUEST_CART_KEY) {
        try {
          setCart(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [user]);

  const completeLogin = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    try {
      const raw = localStorage.getItem(`${USER_KEY_PREFIX}${loggedInUser.phone}`);
      if (raw) {
        const parsed: PersistedUserState = JSON.parse(raw);
        // Merge any guest cart items into saved user cart
        const mergedCart = [...(parsed.cart ?? [])];
        cart.forEach((gItem) => {
          const idx = mergedCart.findIndex(
            (u) =>
              u.productId === gItem.productId && u.weightKg === gItem.weightKg
          );
          if (idx >= 0) {
            mergedCart[idx] = {
              ...mergedCart[idx],
              quantity: Math.max(mergedCart[idx].quantity, gItem.quantity),
            };
          } else {
            mergedCart.push(gItem);
          }
        });
        setCart(mergedCart);
        setOrders(parsed.orders ?? INITIAL_ORDERS);
        setWeeklyPlan(parsed.weeklyPlan ?? EMPTY_WEEKLY_PLAN);
        setSubscriptionActive(Boolean(parsed.subscriptionActive));
        setSavedAddress(parsed.savedAddress ?? DEFAULT_ADDRESS);
      }
    } catch {
      // ignore
    }
    showToast(`Signed in as +91 ${loggedInUser.phone}`);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setUser(null);
    setCart([]);
    localStorage.removeItem(GUEST_CART_KEY);
    showToast("Signed out safely");
  };

  const selectedLocalityId = savedAddress.localityId;
  const setSelectedLocalityId = (id: string) => {
    const loc =
      SERVICEABLE_LOCALITIES.find((l) => l.id === id) ??
      SERVICEABLE_LOCALITIES[0];
    setSavedAddress((prev) => ({
      ...prev,
      localityId: loc.id,
      societyName: loc.societies[0]?.name ?? "",
      pickupPointId: loc.pickupPoints[0]?.id ?? "",
    }));
  };

  const updateProductPrices = (
    productId: string,
    priceHalfKg: number,
    priceOneKg: number
  ) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              priceHalfKg: Math.max(10, Math.round(priceHalfKg)),
              priceOneKg: Math.max(15, Math.round(priceOneKg)),
            }
          : p
      )
    );
    const now = new Date();
    setMandiUpdatedAt(
      `Updated ${now.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      })}`
    );
  };

  const updateProductAdminMeta = (
    productId: string,
    patch: Partial<
      Pick<
        Product,
        | "priceHalfKg"
        | "priceOneKg"
        | "rawMandiCostPerKg"
        | "isAvailable"
        | "dailyPrepCapKg"
      >
    >
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
    if (patch.priceHalfKg !== undefined || patch.priceOneKg !== undefined) {
      const now = new Date();
      setMandiUpdatedAt(
        `Updated ${now.toLocaleTimeString("en-IN", {
          hour: "numeric",
          minute: "2-digit",
        })}`
      );
    }
  };

  const swapOrderProduct = (
    orderId: string,
    oldProductId: string,
    newProductId: string
  ) => {
    const newProd = products.find((p) => p.id === newProductId);
    if (!newProd) return;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          items: o.items.map((item) =>
            item.productId === oldProductId
              ? {
                  ...item,
                  productId: newProd.id,
                  productName: newProd.name,
                  marathiName: newProd.marathiName,
                  category: newProd.category,
                }
              : item
          ),
        };
      })
    );
    showToast(`Swapped item to ${newProd.name}`);
  };

  const logSpoilage = (productId: string, spoiledKg: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || spoiledKg <= 0) return;
    setSpoilageLogs((prev) => [
      {
        id: `sp-${Date.now()}`,
        productId: prod.id,
        productName: prod.name,
        spoiledKg: Number(spoiledKg.toFixed(2)),
        loggedAt: new Date().toLocaleTimeString("en-IN", {
          hour: "numeric",
          minute: "2-digit",
        }),
      },
      ...prev,
    ]);
    showToast(`Logged ${spoiledKg} kg spoilage for ${prod.name}`);
  };

  const addToCart = (productId: string, weightKg: PackWeight) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === productId && item.weightKg === weightKg
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === productId && item.weightKg === weightKg
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { productId, weightKg, quantity: 1 }];
    });
  };

  const updateCartQty = (
    productId: string,
    weightKg: PackWeight,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.weightKg === weightKg
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string, weightKg: PackWeight) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.weightKg === weightKg)
      )
    );
  };

  const getCartQty = (productId: string, weightKg: PackWeight) => {
    return (
      cart.find(
        (item) => item.productId === productId && item.weightKg === weightKg
      )?.quantity ?? 0
    );
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) return sum;
      const unitPrice =
        item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg;
      return sum + unitPrice * item.quantity;
    }, 0);
  }, [cart, products]);

  const completedOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.opsStatus === "DELIVERED" &&
          (!user?.phone || o.customerPhone === user.phone)
      ).length,
    [orders, user]
  );

  const evaluateDiscount = (
    subtotal: number,
    couponCode?: string
  ): DiscountEvaluation => {
    if (subtotal <= 0) {
      return { appliedType: "NONE", appliedLabel: "No discount", discountAmount: 0 };
    }

    const candidates: {
      type: DiscountEvaluation["appliedType"];
      label: string;
      amount: number;
    }[] = [];

    if (subtotal > 200) {
      candidates.push({
        type: "CART_10",
        label: "10% Cart Discount (> ₹200)",
        amount: Math.round(subtotal * 0.1),
      });
    }

    if (completedOrdersCount >= 3) {
      candidates.push({
        type: "LOYALTY",
        label: "5% Repeat Customer Loyalty",
        amount: Math.round(subtotal * 0.05),
      });
    }

    let couponError: string | undefined;
    const trimmed = couponCode?.trim().toUpperCase();
    if (trimmed) {
      const found = COUPONS.find((c) => c.code === trimmed);
      if (!found) {
        couponError = `Code "${trimmed}" not recognized. Try FRESH50 or ZATPAT15.`;
      } else if (subtotal < found.minSubtotal) {
        couponError = `Add ₹${found.minSubtotal - subtotal} more to use ${found.code}.`;
      } else {
        const raw =
          found.type === "FLAT"
            ? found.value
            : Math.round((subtotal * found.value) / 100);
        const capped = found.maxDiscount
          ? Math.min(raw, found.maxDiscount)
          : raw;
        candidates.push({
          type: "COUPON",
          label: `Coupon ${found.code}`,
          amount: capped,
        });
      }
    }

    if (candidates.length === 0) {
      return {
        appliedType: "NONE",
        appliedLabel: "None",
        discountAmount: 0,
        couponError,
      };
    }

    candidates.sort((a, b) => b.amount - a.amount);
    const best = candidates[0];
    return {
      appliedType: best.type,
      appliedLabel: best.label,
      discountAmount: best.amount,
      couponError,
    };
  };

  const placeOrder = (payload: PlaceOrderPayload): Order | null => {
    if (cart.length === 0) return null;

    const orderItems: OrderItem[] = cart
      .map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          productName: prod.name,
          marathiName: prod.marathiName,
          category: prod.category,
          weightKg: item.weightKg,
          quantity: item.quantity,
          unitPrice: item.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg,
        };
      })
      .filter((x): x is OrderItem => x !== null);

    const subtotal = orderItems.reduce(
      (sum, i) => sum + i.unitPrice * i.quantity,
      0
    );
    const discount = evaluateDiscount(subtotal, payload.couponCode);
    const total = Math.max(0, subtotal - discount.discountAmount);
    const isPaid = payload.paymentChoice === "MARK_PAID_ONLINE";

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `ZV-${1045 + orders.length}`,
      customerName: payload.customerName || user?.name || "Guest Customer",
      customerPhone: payload.customerPhone || user?.phone || "9820000000",
      items: orderItems,
      subtotal,
      discountAmount: discount.discountAmount,
      discountLabel: discount.appliedLabel,
      total,
      deliveryType: payload.deliveryType,
      address: payload.address,
      deliveryDay: payload.deliveryDay,
      deliverySlot: payload.deliverySlot,
      paymentLabel: isPaid ? "PAID ONLINE" : `COLLECT ₹${total} VIA QR`,
      isPaid,
      opsStatus: "CONFIRMED",
      createdAt: new Date().toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      }),
    };

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    return newOrder;
  };

  const cancelOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, opsStatus: "CANCELLED" } : o
      )
    );
    showToast("Order cancelled & removed from dispatch queue");
  };

  const reorder = (order: Order) => {
    setCart((prev) => {
      const next = [...prev];
      order.items.forEach((item) => {
        const idx = next.findIndex(
          (c) =>
            c.productId === item.productId && c.weightKg === item.weightKg
        );
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: next[idx].quantity + item.quantity,
          };
        } else {
          next.push({
            productId: item.productId,
            weightKg: item.weightKg,
            quantity: item.quantity,
          });
        }
      });
      return next;
    });
    setIsOrdersOpen(false);
    setIsCartOpen(true);
    showToast(`Added items from ${order.orderNumber} to your basket`);
  };

  const updateOrderStatus = (orderId: string, status: OpsStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              opsStatus: status,
              isPaid: status === "DELIVERED" ? true : o.isPaid,
              paymentLabel:
                status === "DELIVERED" && !o.isPaid
                  ? "COLLECTED VIA QR"
                  : o.paymentLabel,
            }
          : o
      )
    );
  };

  const addPlannerItem = (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight
  ) => {
    setWeeklyPlan((prev) => {
      const slotItems = prev[day][slot];
      const existing = slotItems.find(
        (i) => i.productId === productId && i.weightKg === weightKg
      );
      const updatedSlot = existing
        ? slotItems.map((i) =>
            i.productId === productId && i.weightKg === weightKg
              ? { ...i, quantity: i.quantity + 1 }
              : i
          )
        : [...slotItems, { productId, weightKg, quantity: 1 }];
      return {
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: updatedSlot,
        },
      };
    });
  };

  const updatePlannerItemQty = (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight,
    delta: number
  ) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [slot]: prev[day][slot]
          .map((i) =>
            i.productId === productId && i.weightKg === weightKg
              ? { ...i, quantity: i.quantity + delta }
              : i
          )
          .filter((i) => i.quantity > 0),
      },
    }));
  };

  const removePlannerItem = (
    day: DayOfWeek,
    slot: DeliverySlot,
    productId: string,
    weightKg: PackWeight
  ) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [slot]: prev[day][slot].filter(
          (i) => !(i.productId === productId && i.weightKg === weightKg)
        ),
      },
    }));
  };

  const autoFillBalancedWeek = () => {
    setWeeklyPlan(EMPTY_WEEKLY_PLAN);
    showToast("Auto-filled a balanced 7-day meal-prep week");
  };

  const copyMondayToAll = () => {
    setWeeklyPlan((prev) => {
      const monMorning = prev.MON.MORNING.map((i) => ({ ...i }));
      const monEvening = prev.MON.EVENING.map((i) => ({ ...i }));
      return {
        MON: prev.MON,
        TUE: { MORNING: [...monMorning], EVENING: [...monEvening] },
        WED: { MORNING: [...monMorning], EVENING: [...monEvening] },
        THU: { MORNING: [...monMorning], EVENING: [...monEvening] },
        FRI: { MORNING: [...monMorning], EVENING: [...monEvening] },
        SAT: { MORNING: [...monMorning], EVENING: [...monEvening] },
        SUN: { MORNING: [...monMorning], EVENING: [...monEvening] },
      };
    });
  };

  const clearPlanner = () => {
    setWeeklyPlan({
      MON: { MORNING: [], EVENING: [] },
      TUE: { MORNING: [], EVENING: [] },
      WED: { MORNING: [], EVENING: [] },
      THU: { MORNING: [], EVENING: [] },
      FRI: { MORNING: [], EVENING: [] },
      SAT: { MORNING: [], EVENING: [] },
      SUN: { MORNING: [], EVENING: [] },
    });
  };

  const activateWeeklySubscription = (
    localityId: string,
    societyName: string,
    flatNumber: string
  ): Order | null => {
    const loc =
      SERVICEABLE_LOCALITIES.find((l) => l.id === localityId) ??
      SERVICEABLE_LOCALITIES[0];

    const slotsToSpawn: DeliverySlot[] = ["MORNING", "EVENING"];
    const spawned: Order[] = [];

    slotsToSpawn.forEach((slot, idx) => {
      const slotItems = weeklyPlan.MON[slot];
      if (slotItems.length === 0) return;
      const items: OrderItem[] = slotItems
        .map((si) => {
          const prod = products.find((p) => p.id === si.productId);
          if (!prod) return null;
          return {
            productId: prod.id,
            productName: prod.name,
            marathiName: prod.marathiName,
            category: prod.category,
            weightKg: si.weightKg,
            quantity: si.quantity,
            unitPrice: si.weightKg === 0.5 ? prod.priceHalfKg : prod.priceOneKg,
          };
        })
        .filter((x): x is OrderItem => x !== null);

      const subtotal = items.reduce(
        (s, i) => s + i.unitPrice * i.quantity,
        0
      );
      spawned.push({
        id: `sub-${Date.now()}-${idx}`,
        orderNumber: `ZV-SUB-${1050 + orders.length + idx}`,
        customerName: user?.name || "Weekly Plan Member",
        customerPhone: user?.phone || "9820455100",
        items,
        subtotal,
        discountAmount: Math.round(subtotal * 0.15),
        discountLabel: "15% Weekly Subscription",
        total: Math.round(subtotal * 0.85),
        deliveryType: "HOME_DELIVERY",
        address: {
          localityId: loc.id,
          localityName: loc.name,
          societyName,
          flatNumber,
        },
        deliveryDay: "TODAY",
        deliverySlot: slot,
        paymentLabel: "PAID (WEEKLY PLAN)",
        isPaid: true,
        opsStatus: "CONFIRMED",
        createdAt: "Subscription",
        isSubscriptionDrop: true,
      });
    });

    if (spawned.length > 0) {
      setOrders((prev) => [...spawned, ...prev]);
    }
    setSubscriptionActive(true);
    showToast("7-Day Weekly Subscription activated!");
    return spawned[0] ?? null;
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        isAuthLoading,
        isAuthModalOpen,
        setIsAuthModalOpen,
        completeLogin,
        logout,
        products,
        updateProductPrices,
        updateProductAdminMeta,
        swapOrderProduct,
        spoilageLogs,
        logSpoilage,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        getCartQty,
        clearCart,
        cartCount,
        cartSubtotal,
        completedOrdersCount,
        evaluateDiscount,
        selectedLocalityId,
        setSelectedLocalityId,
        savedAddress,
        setSavedAddress,
        orders,
        placeOrder,
        cancelOrder,
        reorder,
        updateOrderStatus,
        weeklyPlan,
        addPlannerItem,
        updatePlannerItemQty,
        removePlannerItem,
        autoFillBalancedWeek,
        copyMondayToAll,
        clearPlanner,
        activateWeeklySubscription,
        subscriptionActive,
        isCartOpen,
        setIsCartOpen,
        isOrdersOpen,
        setIsOrdersOpen,
        mandiUpdatedAt,
        toastMessage,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#143628] px-4 py-2 text-xs font-medium text-[#FBFBF9] shadow-lg border border-white/15">
          {toastMessage}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
