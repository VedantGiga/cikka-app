export interface RewardProduct {
  name: string;
  brand: string;
  icon: string;
  pts: string;
  stock: boolean;
  cat: string;
  mrp?: string;
  label?: 'NEW' | 'HOT' | 'LOW STOCK';
  leftCount?: number;
}

export interface MallProduct {
  name: string;
  brand: string;
  price: number;
  iconName: string;
  category: string;
  rating: number;
  reviewsCount: number;
  imageUrl?: string;
  description: string;
  pickupPincode?: string;
  originPincode?: string;
  pickupCity?: string;
}

export interface SavedCard {
  id: string;
  bank: string;
  due: number;
  days: number | string;
  last4: string;
  expiry: string;
  theme: [string, string, ...string[]];
}

export const rewardProducts: RewardProduct[] = [
  {
    name: 'Grand Theft Auto VI',
    brand: 'Rockstar Games',
    icon: 'Gamepad2',
    pts: '15,000',
    stock: true,
    cat: 'Electronics',
    leftCount: 12,
  },
  {
    name: 'Swiggy Money Voucher',
    brand: 'Voucher',
    icon: 'Utensils',
    pts: '1,000',
    stock: true,
    cat: 'Vouchers',
    leftCount: 5,
  },
  {
    name: 'Sony WH-1000XM5',
    brand: 'Electronics',
    icon: 'Headphones',
    pts: '25,000',
    stock: true,
    cat: 'Electronics',
    mrp: '₹29,999',
    label: 'NEW',
  },
  {
    name: 'Spotify Premium 12M',
    brand: 'Subscription',
    icon: 'Music',
    pts: '4,000',
    stock: true,
    cat: 'Subscriptions',
    mrp: '₹1,200',
    label: 'HOT',
  },
  {
    name: 'Myntra Gift Card',
    brand: 'Fashion',
    icon: 'Shirt',
    pts: '3,000',
    stock: true,
    cat: 'Vouchers',
    mrp: '₹1,600',
    label: 'LOW STOCK',
  },
  {
    name: 'Uber Vouchers',
    brand: 'Travel',
    icon: 'MapPin',
    pts: '1,500',
    stock: true,
    cat: 'Vouchers',
    mrp: '₹2,000',
  },
];

export const mallProducts: MallProduct[] = [
  {
    name: 'Summer Floral Dress',
    brand: 'Zara',
    price: 1499,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.8,
    reviewsCount: 142,
    imageUrl: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600&q=80',
    description: 'Lightweight summer floral dress designed with breathable premium cotton. Ideal for outdoor brunches and summer trips.',
  },
  {
    name: 'Oversized Hoodie',
    brand: 'H&M',
    price: 1999,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.6,
    reviewsCount: 98,
    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600&q=80',
    description: 'Cozy oversized hoodie crafted from soft fleece cotton blend. Features drop shoulders and double-lined hood.',
  },
  {
    name: 'Silk Blouse',
    brand: 'Mango',
    price: 1299,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.7,
    reviewsCount: 65,
    imageUrl: 'https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80',
    description: 'Elegant long-sleeve silk blouse with button-up front. Versatile styling options for formal and smart-casual looks.',
  },
  {
    name: 'Classic Denim Jacket',
    brand: 'Levi\'s',
    price: 2499,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.9,
    reviewsCount: 220,
    imageUrl: 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=600&q=80',
    description: 'Timeless denim jacket constructed with durable non-stretch denim. Standard fit with chest flap pockets and side welts.',
  },
  {
    name: 'Linen Co-ord Set',
    brand: 'Uniqlo',
    price: 3499,
    iconName: 'Shirt',
    category: 'Apparel',
    rating: 4.5,
    reviewsCount: 43,
    pickupPincode: '226005',
    pickupCity: 'Lucknow, UP',
    imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4b4e5b?w=600&q=80',
    description: 'Breathable pure linen two-piece co-ord set. Includes relaxed trousers and short-sleeve collared shirt.',
  },
  {
    name: 'Sony WH-1000XM5',
    brand: 'Sony',
    price: 29999,
    iconName: 'Headphones',
    category: 'Electronics',
    rating: 4.9,
    reviewsCount: 382,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    description: 'Industry-leading noise cancelling wireless headphones. Equipped with twin processors, 8 microphones, and 30-hour battery life.',
  },
  {
    name: 'Sneakers Pro',
    brand: 'Nike',
    price: 4999,
    iconName: 'Footwear',
    category: 'Footwear',
    rating: 4.8,
    reviewsCount: 189,
    pickupPincode: '122008',
    pickupCity: 'Gurgaon, HR',
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
    description: 'High-performance athletic running sneakers. Features responsive foam cushioning and breathable engineered mesh upper.',
  },
];

export const initialSavedCards: SavedCard[] = [
  {
    id: 'card_1',
    bank: 'HDFC Bank',
    due: 33090,
    days: 3,
    last4: '4291',
    expiry: '12/27',
    theme: ['#1e1b4b', '#312e81', '#4338ca'],
  },
  {
    id: 'card_2',
    bank: 'ICICI Bank',
    due: 12450,
    days: 8,
    last4: '9081',
    expiry: '09/28',
    theme: ['#0f172a', '#1e293b', '#334155'],
  },
  {
    id: 'card_3',
    bank: 'SBI Card',
    due: 45210,
    days: 14,
    last4: '1102',
    expiry: '05/29',
    theme: ['#022c22', '#064e3b', '#0f766e'],
  },
];
