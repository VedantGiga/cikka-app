import { db } from '../../config/db';
import { SavedCard } from '../../types';

export class CardsService {
  public static getUserCards(userId: string): { cards: SavedCard[]; totalDue: number; totalCards: number } {
    const cards = db.cards.filter((c) => c.userId === userId);
    const totalDue = cards.reduce((sum, card) => sum + card.due, 0);
    return {
      cards,
      totalDue,
      totalCards: cards.length,
    };
  }

  public static getCardById(userId: string, cardId: string): SavedCard {
    const card = db.cards.find((c) => c.id === cardId && c.userId === userId);
    if (!card) {
      throw new Error('Credit card not found.');
    }
    return card;
  }

  public static addCard(
    userId: string,
    bank: string,
    last4: string,
    due: number,
    expiry: string,
    cardHolderName?: string
  ): SavedCard {
    if (!bank || !last4 || last4.length !== 4) {
      throw new Error('Bank name and 4-digit card number are required.');
    }

    const cardThemes: string[][] = [
      ['#1e1b4b', '#312e81', '#4338ca'],
      ['#0f172a', '#1e293b', '#334155'],
      ['#022c22', '#064e3b', '#0f766e'],
      ['#4c0519', '#881337', '#be123c'],
    ];

    const randomTheme = cardThemes[Math.floor(Math.random() * cardThemes.length)];

    const newCard: SavedCard = {
      id: `card_${Date.now()}`,
      userId,
      bank,
      cardHolderName: cardHolderName || 'Card Holder',
      due: due || 0,
      days: Math.floor(Math.random() * 15) + 1,
      last4,
      expiry: expiry || '12/28',
      theme: randomTheme,
    };

    db.cards.push(newCard);
    return newCard;
  }

  public static deleteCard(userId: string, cardId: string): void {
    const index = db.cards.findIndex((c) => c.id === cardId && c.userId === userId);
    if (index === -1) {
      throw new Error('Card not found or access denied.');
    }
    db.cards.splice(index, 1);
  }
}
