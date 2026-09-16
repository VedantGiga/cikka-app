import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CartItem {
  id: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  pincode: string;
  pickupAddress?: string;
  qty: number;
}

const CART_STORAGE_KEY = '@cikka_shopping_cart';

export const getCartItems = async (): Promise<CartItem[]> => {
  try {
    const raw = await AsyncStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[Cart Storage Load Error]', err);
    return [];
  }
};

export const saveCartItems = async (items: CartItem[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('[Cart Storage Save Error]', err);
  }
};

export const addToCart = async (productData: any): Promise<CartItem[]> => {
  try {
    const current = await getCartItems();
    
    let rawPrice = 3990;
    if (typeof productData.rawPrice === 'number') {
      rawPrice = productData.rawPrice;
    } else if (typeof productData.price === 'number') {
      rawPrice = productData.price;
    } else if (typeof productData.price === 'string') {
      rawPrice = parseInt(productData.price.replace(/[^0-9]/g, ''), 10) || 3990;
    }

    const name = productData.name || 'Cikka Mall Product';
    const id = productData.id || String(name).toLowerCase().replace(/\s+/g, '-');
    const brand = productData.brand || 'Cikka';
    const image = productData.image || productData.imageUrl || productData.heroImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=80';
    
    const isSneakers = name.toLowerCase().includes('sneaker') || name.toLowerCase().includes('footwear') || brand.toLowerCase().includes('nike');
    const isLinen = name.toLowerCase().includes('linen') || brand.toLowerCase().includes('fabindia');
    const pincode = productData.pincode || (isLinen ? '226005' : '122008');

    const existingIdx = current.findIndex(item => item.id === id || item.name.toLowerCase() === name.toLowerCase());

    let updated: CartItem[];
    if (existingIdx >= 0) {
      updated = [...current];
      updated[existingIdx] = {
        ...updated[existingIdx],
        qty: updated[existingIdx].qty + 1,
      };
    } else {
      const newItem: CartItem = {
        id,
        name,
        brand,
        price: rawPrice,
        image,
        pincode,
        pickupAddress: productData.pickupAddress || `Hub (${pincode})`,
        qty: 1,
      };
      updated = [newItem, ...current];
    }

    await saveCartItems(updated);
    return updated;
  } catch (err) {
    console.warn('[Add to Cart Error]', err);
    return [];
  }
};

export const updateCartQty = async (id: string, delta: number): Promise<CartItem[]> => {
  try {
    const current = await getCartItems();
    const updated = current
      .map(item => {
        if (item.id === id) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    await saveCartItems(updated);
    return updated;
  } catch (err) {
    console.warn('[Update Cart Qty Error]', err);
    return [];
  }
};

export const removeFromCart = async (id: string): Promise<CartItem[]> => {
  try {
    const current = await getCartItems();
    const updated = current.filter(item => item.id !== id);
    await saveCartItems(updated);
    return updated;
  } catch (err) {
    console.warn('[Remove From Cart Error]', err);
    return [];
  }
};

export const clearCart = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(CART_STORAGE_KEY);
  } catch (err) {
    console.warn('[Clear Cart Error]', err);
  }
};
