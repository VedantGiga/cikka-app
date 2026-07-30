import { db } from '../../config/db';
import { User, NotificationItem } from '../../types';

export class UserService {
  public static getProfile(userId: string): User {
    const user = db.findUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }
    return user;
  }

  public static updateProfile(userId: string, name?: string, email?: string): User {
    const user = db.findUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }

    if (name) user.name = name;
    if (email) user.email = email;

    return user;
  }

  public static getWallet(userId: string): {
    coinsBalance: number;
    walletBalance: number;
    recentTransactions: any[];
  } {
    const user = db.findUserById(userId);
    if (!user) throw new Error('User account not found.');

    const userTransactions = db.transactions.filter((t) => t.userId === userId);

    return {
      coinsBalance: user.coinsBalance,
      walletBalance: user.walletBalance,
      recentTransactions: userTransactions,
    };
  }

  public static getNotifications(userId: string): NotificationItem[] {
    const notifs = db.notifications.filter((n) => n.userId === userId);
    // Mark notifications as read
    notifs.forEach((n) => (n.read = true));
    return notifs;
  }
}
