import { db } from '../../config/db';
import { MallProduct, CartItem, MallOrder } from '../../types';

export class MallService {
  public static getProducts(category?: string, search?: string): MallProduct[] {
    let list = db.mallProducts;

    if (category && category !== 'All') {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public static getProductById(id: string): MallProduct {
    const product = db.mallProducts.find((p) => p.id === id);
    if (!product) {
      throw new Error('Product not found in mall catalog.');
    }
    return product;
  }

  public static getCart(userId: string): { items: CartItem[]; totalAmount: number } {
    const items = db.cart;
    const totalAmount = items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    return { items, totalAmount };
  }

  public static addToCart(
    userId: string,
    productId: string,
    quantity: number = 1
  ): { items: CartItem[]; totalAmount: number } {
    const product = db.mallProducts.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found.');

    const existingIndex = db.cart.findIndex((i) => i.productId === productId);

    if (quantity <= 0) {
      // Remove item if quantity 0
      if (existingIndex !== -1) {
        db.cart.splice(existingIndex, 1);
      }
    } else if (existingIndex !== -1) {
      db.cart[existingIndex].quantity = quantity;
    } else {
      db.cart.push({
        productId,
        quantity,
        product,
      });
    }

    return this.getCart(userId);
  }

  public static checkout(
    userId: string,
    shippingAddress: string,
    paymentMethod: string = 'UPI'
  ): MallOrder {
    if (db.cart.length === 0) {
      throw new Error('Shopping cart is empty.');
    }

    const cartData = this.getCart(userId);

    const newOrder: MallOrder = {
      id: `order_${Date.now()}`,
      userId,
      items: [...db.cart],
      totalAmount: cartData.totalAmount,
      status: 'PLACED',
      shippingAddress: shippingAddress || 'Default Address, Mumbai',
      paymentMethod,
      createdAt: new Date().toISOString(),
    };

    db.orders.push(newOrder);

    // Clear cart after checkout
    db.cart = [];

    // Push Notification
    db.notifications.push({
      id: `notif_${Date.now()}`,
      userId,
      title: 'Order Placed!',
      message: `Your order ${newOrder.id} for ₹${newOrder.totalAmount} has been placed successfully.`,
      type: 'ORDER',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return newOrder;
  }

  public static getOrders(userId: string): MallOrder[] {
    return db.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}
