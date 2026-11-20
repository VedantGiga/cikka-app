/**
 * In-memory state for the most recently placed order.
 * Ensures the order placed screen always renders the exact product details,
 * title, brand, image, and variant from checkout without relying solely on URL params.
 */

export interface PlacedOrderData {
  step?: string;
  total?: string;
  finalTotal?: number;
  paymentId?: string;
  orderId?: string;
  carrier?: string;
  paymentMethod?: string;
  ciPointsEarned?: number | string;
  cashbackEarned?: number | string;
  orderProcessing?: boolean;
  productTitle?: string;
  productBrand?: string;
  productImage?: string;
  productVariant?: string;
  productPrice?: string;
  shippingAddress?: string;
  items?: string;
  item?: string;
  [key: string]: any;
}

let _lastPlacedOrder: PlacedOrderData | null = null;

export const setGlobalLastPlacedOrder = (data: PlacedOrderData | null) => {
  if (data && typeof data === 'object') {
    _lastPlacedOrder = { ...data };
  } else {
    _lastPlacedOrder = null;
  }
};

export const getGlobalLastPlacedOrder = (): PlacedOrderData | null => {
  return _lastPlacedOrder;
};

export const clearGlobalLastPlacedOrder = () => {
  _lastPlacedOrder = null;
};
