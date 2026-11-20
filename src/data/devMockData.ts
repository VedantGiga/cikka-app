/**
 * ══════════════════════════════════════════════════════════════════════════
 * CIKKA DEV MOCK DATA REPOSITORY
 * ══════════════════════════════════════════════════════════════════════════
 * This file serves as the centralized development & bypass mock dataset
 * for testing every screen, tab, drawer, and edge case across Cikka App.
 *
 * TO ADD DATA FOR OTHER SCREENS:
 * Simply define the typed interface and data array/object in its dedicated
 * section below, then export both individually and within DEV_MOCK_DATA.
 *
 * CURRENT ACTIVE SECTIONS:
 * 1. SECTION 1: My Orders & Redemptions (ProfileScreen)
 * 2. SECTION 2: Payment Cards (For testing cards drawer / management)
 * 3. SECTION 3: Notifications (For testing notification bell / sheet)
 * 4. SECTION 4: Future Screens Placeholder (Wallet, Vouchers, Rewards)
 * ══════════════════════════════════════════════════════════════════════════
 */

// ──────────────────────────────────────────────────────────────────────────
// SECTION 1: MY ORDERS & REDEMPTIONS (ProfileScreen)
// ──────────────────────────────────────────────────────────────────────────

export interface MockOrderItem {
  id: string;
  internalId?: string;
  totalAmount?: number;
  isLive?: boolean;
  type?: 'PRODUCT' | 'PAYMENT' | 'REWARD';
  title: string;
  brand: string;
  variant: string;
  image: string;
  price: string;
  cashPaid: string;
  date: string;
  deliveredDate?: string;
  returnWindowEnded?: boolean;
  status: 'IN_TRANSIT' | 'DELIVERED' | 'EXCHANGE_IN_PROGRESS' | 'CANCELLED' | 'SUCCESS';
  statusText: string;
  statusSubtext: string;
  rewardWithdrawn: boolean;
  courier: string;
  rating?: number;
  reviewText?: string;
  exchangeAddress?: string;
  trackingHistory?: { step: string; date: string; done: boolean; current?: boolean }[];
  // Payment specific fields:
  paymentAmount?: string;
  paymentBank?: string;
  pointsEarned?: string;
  txRef?: string;
  // Reward specific fields:
  withdrawalDestination?: string;
}

export const DEV_MOCK_ORDERS: MockOrderItem[] = [
  // 1. Delivered Product - Within 7-Day Window (Ready for Review, Exchange, or Return)
  {
    id: 'ORD-89241',
    internalId: 'internal-ord-89241',
    totalAmount: 3299,
    isLive: false,
    type: 'PRODUCT',
    title: 'Navy Blue Pure Linen Long Sleeve Shirt',
    brand: 'AERAA',
    variant: 'Navy Blue • Size L',
    image: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&auto=format&fit=crop&q=80',
    price: '3,299 Pts',
    cashPaid: '₹0.00',
    date: '18 Nov 2026',
    deliveredDate: '19 Nov 2026',
    returnWindowEnded: false,
    status: 'DELIVERED',
    statusText: 'Delivered',
    statusSubtext: 'Delivered on 19 Nov via Standard Delivery (7-day exchange/return window active)',
    rewardWithdrawn: false,
    courier: 'Standard Express Delivery • AWB: #CK-98240182',
    trackingHistory: [
      { step: 'Order Confirmed', date: '18 Nov 2026, 10:15 AM', done: true },
      { step: 'Packed & Dispatched', date: '18 Nov 2026, 03:40 PM', done: true },
      { step: 'In Transit', date: '19 Nov 2026, 08:30 AM', done: true },
      { step: 'Delivered', date: '19 Nov 2026, 02:45 PM', done: true },
    ],
  },

  // 2. Delivered Product - 7-Day Window Ended & Already Rated (Shows 5★ Reviewed)
  {
    id: 'ORD-77192',
    internalId: 'internal-ord-77192',
    totalAmount: 3299,
    isLive: false,
    type: 'PRODUCT',
    title: 'Pure Linen Band Collar Shirt',
    brand: 'AERAA',
    variant: 'Olive Green • Size M',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80',
    price: '3,299 Pts',
    cashPaid: '₹0.00',
    date: '02 Nov 2026',
    deliveredDate: '05 Nov 2026',
    returnWindowEnded: true,
    status: 'DELIVERED',
    statusText: 'Delivered',
    statusSubtext: 'Delivered on 05 Nov via Express Delivery',
    rewardWithdrawn: false,
    courier: 'Express Delivery • AWB: #CK-77192004',
    rating: 5,
    reviewText: 'Exceptional linen quality and perfect tailored fit. Super breathable for summer!',
    trackingHistory: [
      { step: 'Order Confirmed', date: '02 Nov 2026, 11:20 AM', done: true },
      { step: 'Packed & Dispatched', date: '03 Nov 2026, 02:00 PM', done: true },
      { step: 'In Transit', date: '04 Nov 2026, 09:15 AM', done: true },
      { step: 'Delivered', date: '05 Nov 2026, 04:30 PM', done: true },
    ],
  },

  // 3. In-Transit Product (Live Tracking Stepper, Cancel Order, Courier Info)
  {
    id: 'ORD-94512',
    internalId: 'internal-ord-94512',
    totalAmount: 28990,
    isLive: false,
    type: 'PRODUCT',
    title: 'Sony WH-1000XM5 Noise Cancelling Headphones',
    brand: 'SONY',
    variant: 'Midnight Black • Wireless Over-Ear',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    price: '28,990 Pts',
    cashPaid: '₹0.00',
    date: '19 Nov 2026',
    returnWindowEnded: false,
    status: 'IN_TRANSIT',
    statusText: 'In Transit',
    statusSubtext: 'Out for delivery • Courier partner Gurgaon Fulfillment Hub (122008)',
    rewardWithdrawn: false,
    courier: 'Express Delivery • AWB: #BD-902847291',
    trackingHistory: [
      { step: 'Order Confirmed', date: '19 Nov 2026, 09:12 AM', done: true },
      { step: 'Packed & Dispatched', date: '19 Nov 2026, 01:25 PM', done: true },
      { step: 'In Transit', date: '20 Nov 2026, 07:15 AM', done: true, current: true },
      { step: 'Delivered', date: 'Expected Today by 8:00 PM', done: false },
    ],
  },

  // 4. Payment Order (Credit Card Bill Payment - Shows in Payments Tab)
  {
    id: 'PAY-40291',
    internalId: 'internal-pay-40291',
    totalAmount: 24850,
    isLive: false,
    type: 'PAYMENT',
    title: 'HDFC Regalia Credit Card Bill Payment',
    brand: 'HDFC BANK',
    variant: 'Primary Card ending in ••4028',
    image: '',
    price: '₹24,850.00',
    cashPaid: '₹24,850.00',
    paymentAmount: '₹24,850.00',
    paymentBank: 'HDFC Bank Credit Card (••4028)',
    pointsEarned: '+2,485 CI Pts',
    txRef: 'TXN-HDFC-99201',
    date: '17 Nov 2026',
    status: 'SUCCESS',
    statusText: 'Payment Successful',
    statusSubtext: 'Credited instantly to card account • Ref: TXN-HDFC-99201',
    rewardWithdrawn: false,
    courier: '',
    trackingHistory: [],
  },

  // 5. Reward Withdrawn Order (100% Corporate Funded - Locked Return/Cancel test)
  {
    id: 'ORD-65103',
    internalId: 'internal-ord-65103',
    totalAmount: 24900,
    isLive: false,
    type: 'REWARD',
    title: 'Apple AirPods Pro (2nd Gen)',
    brand: 'APPLE',
    variant: 'White • MagSafe USB-C Case',
    image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&auto=format&fit=crop&q=80',
    price: '24,900 Pts',
    cashPaid: '₹0.00',
    date: '14 Nov 2026',
    deliveredDate: '16 Nov 2026',
    returnWindowEnded: false,
    status: 'DELIVERED',
    statusText: 'Delivered',
    statusSubtext: 'Delivered on 16 Nov • 100% Cikka Corporate Funded',
    rewardWithdrawn: true,
    courier: 'Express Delivery • AWB: #CK-6510398',
    trackingHistory: [
      { step: 'Order Confirmed', date: '14 Nov 2026, 11:00 AM', done: true },
      { step: 'Packed & Dispatched', date: '14 Nov 2026, 04:30 PM', done: true },
      { step: 'In Transit', date: '15 Nov 2026, 09:00 AM', done: true },
      { step: 'Delivered', date: '16 Nov 2026, 01:20 PM', done: true },
    ],
  },

  // 6. Exchange In Progress Order (Shows Violet Status Badge & Replacement Info)
  {
    id: 'ORD-58190',
    internalId: 'internal-ord-58190',
    totalAmount: 3899,
    isLive: false,
    type: 'PRODUCT',
    title: 'Linen Cuban Collar Shirt',
    brand: 'AERAA',
    variant: 'Bright White • Size L (Replacement)',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80',
    price: '3,899 Pts',
    cashPaid: '₹0.00',
    date: '10 Nov 2026',
    status: 'EXCHANGE_IN_PROGRESS',
    statusText: 'Exchange In Progress',
    statusSubtext: 'Replacement dispatched • Courier pickup scheduled for tomorrow',
    rewardWithdrawn: false,
    courier: 'Express Delivery • AWB: #CK-EX-58190',
    trackingHistory: [
      { step: 'Exchange Requested', date: '12 Nov 2026, 02:15 PM', done: true },
      { step: 'Pickup Scheduled', date: '13 Nov 2026, 10:00 AM', done: true },
      { step: 'Replacement Dispatched', date: '14 Nov 2026, 05:20 PM', done: true, current: true },
      { step: 'Delivery & Exchange', date: 'Expected Tomorrow', done: false },
    ],
  },
];

// ──────────────────────────────────────────────────────────────────────────
// SECTION 2: PAYMENT CARDS (Placeholder ready for card management screens)
// ──────────────────────────────────────────────────────────────────────────

export interface MockCreditCard {
  id: string;
  bankName: string;
  cardName: string;
  cardNumberMasked: string;
  cardNetwork: 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX';
  billingCycleDay: number;
  dueAmount: number;
  totalLimit: number;
  availableLimit: number;
  dueDate: string;
}

export const DEV_MOCK_CARDS: MockCreditCard[] = [
  {
    id: 'card-1',
    bankName: 'HDFC Bank',
    cardName: 'Regalia Gold Credit Card',
    cardNumberMasked: '•••• •••• •••• 4028',
    cardNetwork: 'VISA',
    billingCycleDay: 15,
    dueAmount: 24850,
    totalLimit: 500000,
    availableLimit: 475150,
    dueDate: '28 Nov 2026',
  },
  {
    id: 'card-2',
    bankName: 'ICICI Bank',
    cardName: 'Sapphiro Credit Card',
    cardNumberMasked: '•••• •••• •••• 7819',
    cardNetwork: 'MASTERCARD',
    billingCycleDay: 5,
    dueAmount: 12400,
    totalLimit: 350000,
    availableLimit: 337600,
    dueDate: '18 Nov 2026',
  },
];

// ──────────────────────────────────────────────────────────────────────────
// SECTION 3: NOTIFICATIONS (Placeholder ready for notification drawers/pages)
// ──────────────────────────────────────────────────────────────────────────

export interface MockNotification {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  unread: boolean;
  category: 'ORDER' | 'PAYMENT' | 'REWARD' | 'OFFER';
}

export const DEV_MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: 'notif-1',
    title: 'Order Delivered! 🎉',
    description: 'Your Navy Blue Pure Linen Long Sleeve Shirt has been delivered.',
    timeAgo: '2h ago',
    unread: true,
    category: 'ORDER',
  },
  {
    id: 'notif-2',
    title: 'Bill Payment Successful',
    description: '₹24,850.00 credited to HDFC Regalia Card. +2,485 CI Pts earned!',
    timeAgo: '1d ago',
    unread: false,
    category: 'PAYMENT',
  },
];

// ──────────────────────────────────────────────────────────────────────────
// MASTER CONTAINER: DEV_MOCK_DATA
// ──────────────────────────────────────────────────────────────────────────

export const DEV_MOCK_DATA = {
  orders: DEV_MOCK_ORDERS,
  cards: DEV_MOCK_CARDS,
  notifications: DEV_MOCK_NOTIFICATIONS,
};

export default DEV_MOCK_DATA;
