import { db } from '../../config/db';
import { RewardProduct, ClaimedCoupon } from '../../types';

export class RewardsService {
  public static getRewardProducts(category?: string): RewardProduct[] {
    if (category && category !== 'All') {
      return db.rewardProducts.filter(
        (r) => r.cat.toLowerCase() === category.toLowerCase()
      );
    }
    return db.rewardProducts;
  }

  public static getCoinBalance(userId: string): { coinsBalance: number; walletBalance: number } {
    const user = db.findUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }
    return {
      coinsBalance: user.coinsBalance,
      walletBalance: user.walletBalance,
    };
  }

  public static redeemReward(
    userId: string,
    rewardId: string
  ): { coupon: ClaimedCoupon; remainingCoins: number } {
    const user = db.findUserById(userId);
    if (!user) throw new Error('User account not found.');

    const reward = db.rewardProducts.find((r) => r.id === rewardId);
    if (!reward) throw new Error('Reward product not found.');

    if (!reward.stock) throw new Error('Item is currently out of stock.');

    if (user.coinsBalance < reward.pts) {
      throw new Error(
        `Insufficient Cikka Coins. You need ${reward.pts} coins but have ${user.coinsBalance}.`
      );
    }

    // Atomic Coin Deduction
    user.coinsBalance -= reward.pts;

    if (reward.leftCount && reward.leftCount > 0) {
      reward.leftCount -= 1;
      if (reward.leftCount === 0) reward.stock = false;
    }

    const uniqueCode = `${reward.brand.toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const coupon: ClaimedCoupon = {
      id: `cpn_${Date.now()}`,
      userId,
      rewardId: reward.id,
      title: reward.name,
      brand: reward.brand,
      code: reward.code || uniqueCode,
      ptsSpent: reward.pts,
      claimedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days expiry
    };

    db.claimedCoupons.push(coupon);

    // Push notification
    db.notifications.push({
      id: `notif_${Date.now()}`,
      userId,
      title: 'Reward Claimed!',
      message: `Redeemed ${reward.name} for ${reward.pts} Cikka Coins. Code: ${coupon.code}`,
      type: 'REWARD',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return {
      coupon,
      remainingCoins: user.coinsBalance,
    };
  }

  public static getMyCoupons(userId: string): ClaimedCoupon[] {
    return db.claimedCoupons.filter((c) => c.userId === userId);
  }
}
