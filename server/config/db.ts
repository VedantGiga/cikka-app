import {
  User,
  OTPRecord,
  SavedCard,
  PaymentTransaction,
  RewardProduct,
  ClaimedCoupon,
  MallProduct,
  CartItem,
  MallOrder,
  NotificationItem,
} from '../types';

// Default Seed User
const initialUsers: User[] = [
  {
    id: 'usr_demo_1',
    phone: '9876543210',
    name: 'Rahul Sharma',
    email: 'rahul.sharma@example.com',
    panNumber: 'ABCDE1234F',
    isKycVerified: true,
    coinsBalance: 12500,
    walletBalance: 1500,
    createdAt: new Date().toISOString(),
  },
];

// Initial Cards (Matching frontend cikka_data.ts)
const initialCards: SavedCard[] = [
  {
    id: 'card_1',
    userId: 'usr_demo_1',
    bank: 'HDFC Bank',
    due: 33090,
    days: 3,
    last4: '4291',
    expiry: '12/27',
    theme: ['#1e1b4b', '#312e81', '#4338ca'],
  },
  {
    id: 'card_2',
    userId: 'usr_demo_1',
    bank: 'ICICI Bank',
    due: 12450,
    days: 8,
    last4: '9081',
    expiry: '09/28',
    theme: ['#0f172a', '#1e293b', '#334155'],
  },
  {
    id: 'card_3',
    userId: 'usr_demo_1',
    bank: 'SBI Card',
    due: 45210,
    days: 14,
    last4: '1102',
    expiry: '05/29',
    theme: ['#022c22', '#064e3b', '#0f766e'],
  },
];

// Initial Reward Products
const initialRewardProducts: RewardProduct[] = [
  {
    id: 'rew_1',
    name: 'Grand Theft Auto VI',
    brand: 'Rockstar Games',
    icon: 'Gamepad2',
    pts: 15000,
    stock: true,
    cat: 'Electronics',
    leftCount: 12,
    code: 'GTA6-REDEEM-X90',
  },
  {
    id: 'rew_2',
    name: 'Swiggy Money Voucher',
    brand: 'Voucher',
    icon: 'Utensils',
    pts: 1000,
    stock: true,
    cat: 'Vouchers',
    leftCount: 5,
    code: 'SWIGGY-CIKKA-500',
  },
  {
    id: 'rew_3',
    name: 'Sony WH-1000XM5',
    brand: 'Electronics',
    icon: 'Headphones',
    pts: 25000,
    stock: true,
    cat: 'Electronics',
    mrp: '₹29,999',
    label: 'NEW',
    code: 'SONY-HEAD-X100',
  },
  {
    id: 'rew_4',
    name: 'Spotify Premium 12M',
    brand: 'Subscription',
    icon: 'Music',
    pts: 4000,
    stock: true,
    cat: 'Subscriptions',
    mrp: '₹1,200',
    label: 'HOT',
    code: 'SPOTIFY-12M-PASS',
  },
  {
    id: 'rew_5',
    name: 'Myntra Gift Card',
    brand: 'Fashion',
    icon: 'Shirt',
    pts: 3000,
    stock: true,
    cat: 'Vouchers',
    mrp: '₹1,600',
    label: 'LOW STOCK',
    code: 'MYNTRA-CIKKA-2026',
  },
];

// Initial Mall Products
const initialMallProducts: MallProduct[] = [
  {
    id: 'prod_1',
    name: 'Summer Floral Dress',
    brand: 'Zara',
    price: 1499,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.8,
    reviewsCount: 142,
    imageUrl: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600&q=80',
    description: 'Lightweight summer floral dress designed with breathable premium cotton. Ideal for outdoor brunches.',
  },
  {
    id: 'prod_2',
    name: 'Oversized Hoodie',
    brand: 'H&M',
    price: 1999,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.6,
    reviewsCount: 98,
    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600&q=80',
    description: 'Cozy oversized hoodie crafted from soft fleece cotton blend. Features drop shoulders.',
  },
  {
    id: 'prod_3',
    name: 'Sony WH-1000XM5',
    brand: 'Sony',
    price: 29999,
    iconName: 'Headphones',
    category: 'Electronics',
    rating: 4.9,
    reviewsCount: 382,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    description: 'Industry-leading noise cancelling wireless headphones equipped with twin processors.',
  },
  {
    id: 'prod_4',
    name: 'Sneakers Pro',
    brand: 'Nike',
    price: 4999,
    iconName: 'Footwear',
    category: 'Footwear',
    rating: 4.8,
    reviewsCount: 189,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
    description: 'High-performance athletic running sneakers with responsive foam cushioning.',
  },
];

// In-Memory Database Class
class DatabaseStore {
  public users: User[] = [...initialUsers];
  public otps: OTPRecord[] = [];
  public cards: SavedCard[] = [...initialCards];
  public transactions: PaymentTransaction[] = [];
  public rewardProducts: RewardProduct[] = [...initialRewardProducts];
  public claimedCoupons: ClaimedCoupon[] = [];
  public mallProducts: MallProduct[] = [...initialMallProducts];
  public cart: CartItem[] = [];
  public orders: MallOrder[] = [];
  public notifications: NotificationItem[] = [
    {
      id: 'notif_1',
      userId: 'usr_demo_1',
      title: 'Welcome to Cikka!',
      message: 'Earn coins on every credit card bill payment.',
      type: 'INFO',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ];

  // Helper Methods
  public findUserByPhone(phone: string): User | undefined {
    return this.users.find((u) => u.phone === phone);
  }

  public findUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  public saveOTP(phone: string, otp: string): void {
    this.otps = this.otps.filter((o) => o.phone !== phone);
    this.otps.push({
      phone,
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 mins expiration
    });
  }

  public verifyOTP(phone: string, otp: string): boolean {
    const record = this.otps.find((o) => o.phone === phone && o.otp === otp);
    if (!record) return false;
    if (Date.now() > record.expiresAt) return false;
    this.otps = this.otps.filter((o) => o.phone !== phone);
    return true;
  }
}

export const db = new DatabaseStore();
