/**
 * Cikka Help Center Intelligence Engine - Type Definitions
 * 
 * Strict contracts for local, rule-based conversation processing,
 * intent resolution, multi-turn memory, and action hooks.
 */

export type IntentCategory =
  | 'payments'
  | 'orders'
  | 'rewards'
  | 'account'
  | 'seller'
  | 'security'
  | 'support'
  | 'smalltalk'
  | 'fintech_literacy'
  | 'bbps'
  | 'fallback';

export interface ActionHook {
  type: 'navigate' | 'ticket' | 'external';
  screen?: string;
  params?: Record<string, any>;
  /** Opened in the browser (type 'external'). */
  url?: string;
  label: string;
}

export interface IntentDefinition {
  id: string;
  category: IntentCategory;
  priority: number;
  // High-confidence exact and near-exact matching phrases
  phrases: string[];
  // Key domain phrases with heavy scoring weight
  strongKeywords: string[];
  // General domain association words
  normalKeywords: string[];
  // If user provides an elliptic follow-up under this intent (e.g. "how long?", "why?")
  followUpMap?: Record<string, string>;
  // Fallback suggestions to display when this intent is resolved
  suggestedQuestions: string[];
  // In-app navigation or action hook if applicable
  actionHook?: ActionHook;
}

export interface KnowledgeItem {
  id: string;
  intentId: string;
  category: IntentCategory;
  title: string;
  shortTitle: string;
  // Multiple response variations for conversational freshness
  responses: string[];
  // Context-specific follow-up answers for elliptic questions like "how long?", "why?"
  contextualFollowUps?: Record<string, string>;
  suggestedQuestions: string[];
  actionHook?: ActionHook;
  metadata?: {
    verified: boolean;
    isDemonstration?: boolean;
    module: string;
  };
}

export interface ConversationTurn {
  id: string;
  role: 'user' | 'bot';
  text: string;
  intentId?: string;
  category?: IntentCategory;
  timestamp: number;
}

export interface ConversationContext {
  sessionId: string;
  lastIntentId?: string;
  lastCategory?: IntentCategory;
  lastEntities?: {
    orderId?: string;
    transactionId?: string;
    bankName?: string;
    brand?: string;
    amount?: string;
  };
  turnCount: number;
  history: ConversationTurn[];
  pendingClarification?: {
    candidateIntentIds: string[];
    promptText: string;
    options: string[];
  };
}

export interface MatchScoreResult {
  intentId: string;
  category: IntentCategory;
  confidence: number;
  matchType: 'exact' | 'phrase' | 'scored' | 'contextual' | 'fallback';
  matchedKeywords: string[];
  isClarificationNeeded?: boolean;
  candidateIntents?: string[];
}

export interface UserLiveSnapshot {
  user?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  cards?: Array<{
    id: string;
    bankName: string;
    last4: string;
    network?: string;
    totalDue?: number;
    minDue?: number;
    dueDate?: string;
    billStatus?: string;
  }>;
  wallet?: {
    ciPoints: number;
    cashRupees: number;
    cashPaise?: number;
    lifetimeEarnedPoints?: number;
    lifetimeEarnedRupees?: number;
  };
  orders?: Array<{
    id: string;
    title: string;
    price: string;
    totalAmount?: number;
    date: string;
    status: 'PENDING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED' | 'EXCHANGE' | string;
    statusText?: string;
    courier?: string;
    trackingNumber?: string;
    deliveredDate?: string;
  }>;
  cart?: {
    itemCount: number;
    totalAmount?: number;
  };
  wishlistCount?: number;
  addresses?: Array<{
    id?: string;
    type?: string;
    city?: string;
    state?: string;
    pincode?: string;
    isDefault?: boolean;
  }>;
}

export interface ChatbotEngineResponse {
  text: string;
  intentId: string;
  category: IntentCategory;
  confidence: number;
  suggestedQuestions: string[];
  actionHook?: ActionHook;
  updatedContext: ConversationContext;
}
