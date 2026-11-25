/**
 * Cikka Help Center - In-Memory Conversation State Manager
 * 
 * Manages active session context, multi-turn history,
 * domain entity extraction, topic continuity, and session resets.
 */

import { ConversationContext, ConversationTurn, IntentCategory } from './types';

export function createInitialContext(sessionId?: string): ConversationContext {
  return {
    sessionId: sessionId || `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    turnCount: 0,
    history: [],
  };
}

/**
 * Extracts domain entities like Order IDs, UTRs, or amounts from user messages.
 */
export function extractEntities(text: string): Record<string, string> {
  const entities: Record<string, string> = {};

  // Order ID pattern (e.g. ORD_12345 or #114666577)
  const orderMatch = text.match(/(?:ord[_\-\s]?\d+|#\d{6,12})/i);
  if (orderMatch) {
    entities.orderId = orderMatch[0].trim();
  }

  // UTR pattern (12-digit numeric or alphanumeric bank reference)
  const utrMatch = text.match(/\b\d{12}\b/);
  if (utrMatch) {
    entities.transactionId = utrMatch[0];
  }

  // Rupee amount pattern (e.g. ₹500, Rs. 1000, 500 rs)
  const amountMatch = text.match(/(?:(?:₹|rs\.?)\s*\d+(?:,\d+)*(?:\.\d+)?|\b\d+\s*(?:rs|rupees)\b)/i);
  if (amountMatch) {
    entities.amount = amountMatch[0].trim();
  }

  return entities;
}

/**
 * Records a user turn and updates context state.
 */
export function recordUserTurn(
  context: ConversationContext,
  userMessage: string
): ConversationContext {
  const turnId = `turn_user_${Date.now()}`;
  const extracted = extractEntities(userMessage);

  const turn: ConversationTurn = {
    id: turnId,
    role: 'user',
    text: userMessage,
    timestamp: Date.now(),
  };

  return {
    ...context,
    turnCount: context.turnCount + 1,
    history: [...context.history.slice(-15), turn], // keep last 15 turns
    lastEntities: {
      ...(context.lastEntities || {}),
      ...extracted,
    },
  };
}

/**
 * Records bot response and cements active intent/category.
 */
export function recordBotTurn(
  context: ConversationContext,
  botResponse: string,
  intentId: string,
  category: IntentCategory
): ConversationContext {
  const turnId = `turn_bot_${Date.now()}`;

  const turn: ConversationTurn = {
    id: turnId,
    role: 'bot',
    text: botResponse,
    intentId,
    category,
    timestamp: Date.now(),
  };

  return {
    ...context,
    lastIntentId: intentId,
    lastCategory: category,
    turnCount: context.turnCount + 1,
    history: [...context.history.slice(-15), turn],
    pendingClarification: undefined, // cleared on response
  };
}
