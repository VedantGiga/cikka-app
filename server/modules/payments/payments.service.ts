import { db } from '../../config/db';
import { PaymentTransaction, PaymentStatus } from '../../types';

export class PaymentsService {
  public static initiatePayment(
    userId: string,
    amount: number,
    cardId?: string,
    paymentMethod: 'UPI' | 'CREDIT_CARD' | 'NET_BANKING' = 'UPI'
  ): PaymentTransaction {
    if (!amount || amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const coinsEarned = Math.floor(amount * 0.1); // 10% reward coins

    const transaction: PaymentTransaction = {
      id: `tx_${Date.now()}`,
      userId,
      cardId,
      amount,
      gatewayOrderId: `order_gw_${Math.floor(100000 + Math.random() * 900000)}`,
      paymentMethod,
      status: 'PENDING',
      coinsEarned,
      createdAt: new Date().toISOString(),
    };

    db.transactions.push(transaction);
    return transaction;
  }

  public static verifyPayment(
    userId: string,
    transactionId: string,
    status: PaymentStatus = 'SUCCESS'
  ): { transaction: PaymentTransaction; coinsEarned: number; updatedDue?: number } {
    const transaction = db.transactions.find(
      (t) => t.id === transactionId && t.userId === userId
    );

    if (!transaction) {
      throw new Error('Transaction record not found.');
    }

    transaction.status = status;
    let updatedDue: number | undefined = undefined;

    if (status === 'SUCCESS') {
      const user = db.findUserById(userId);
      if (user) {
        user.coinsBalance += transaction.coinsEarned;
      }

      // If tied to a credit card, deduct card due
      if (transaction.cardId) {
        const card = db.cards.find((c) => c.id === transaction.cardId);
        if (card) {
          card.due = Math.max(0, card.due - transaction.amount);
          updatedDue = card.due;
        }
      }

      // Add Notification
      db.notifications.push({
        id: `notif_${Date.now()}`,
        userId,
        title: 'Payment Successful!',
        message: `Paid ₹${transaction.amount}. You earned ${transaction.coinsEarned} Cikka Coins!`,
        type: 'PAYMENT',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    return {
      transaction,
      coinsEarned: status === 'SUCCESS' ? transaction.coinsEarned : 0,
      updatedDue,
    };
  }

  public static getPaymentHistory(userId: string): PaymentTransaction[] {
    return db.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public static handleWebhook(payload: any): void {
    const { transactionId, status } = payload;
    if (transactionId) {
      const tx = db.transactions.find((t) => t.id === transactionId);
      if (tx) {
        tx.status = status || 'SUCCESS';
      }
    }
  }
}
