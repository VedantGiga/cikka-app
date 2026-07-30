export interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  panNumber?: string;
  isKycVerified: boolean;
  coinsBalance: number;
  walletBalance: number;
  createdAt: string;
}

export interface OTPRecord {
  phone: string;
  otp: string;
  expiresAt: number;
}

export interface SavedCard {
  id: string;
  userId: string;
  bank: string;
  cardHolderName?: string;
  due: number;
  days: number | string;
  last4: string;
  expiry: string;
  theme: string[];
}

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface PaymentTransaction {
  id: string;
  userId: string;
  cardId?: string;
  amount: number;
  gatewayOrderId?: string;
  paymentMethod: 'UPI' | 'CREDIT_CARD' | 'NET_BANKING';
  status: PaymentStatus;
  scheduledDate?: string;
  coinsEarned: number;
  createdAt: string;
}

export interface RewardProduct {
  id: string;
  name: string;
  brand: string;
  icon: string;
  pts: number;
  stock: boolean;
  cat: string;
  mrp?: string;
  label?: 'NEW' | 'HOT' | 'LOW STOCK';
  leftCount?: number;
  code?: string;
}

export interface ClaimedCoupon {
  id: string;
  userId: string;
  rewardId: string;
  title: string;
  brand: string;
  code: string;
  ptsSpent: number;
  claimedAt: string;
  expiresAt: string;
}

export interface MallProduct {
  id: string;
  name: string;
  brand: string;
  price: number;
  iconName: string;
  category: string;
  rating: number;
  reviewsCount: number;
  imageUrl?: string;
  description: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: MallProduct;
}

export interface MallOrder {
  id: string;
  userId: string;
  items: CartItem[];
  totalAmount: number;
  status: 'PLACED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  shippingAddress: string;
  paymentMethod: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'PAYMENT' | 'REWARD' | 'ORDER';
  read: boolean;
  createdAt: string;
}
