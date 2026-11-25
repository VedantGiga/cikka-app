/**
 * Cikka Help Center - Intelligent Dynamic Fallback & Semantic Agent
 * 
 * Provides dynamic, conversational recovery for unmatched or ambiguous queries.
 * Analyzes semantic keywords in real-time, extracts intent cues, and formulates
 * natural, respectful, tailored responses without rigid canned lists.
 */

import { CIKKA_KNOWLEDGE_BASE } from './knowledgeBase';
import { ActionHook, ChatbotEngineResponse, ConversationContext } from './types';

export function handleClarification(
  candidateIntentIds: string[],
  context: ConversationContext
): ChatbotEngineResponse {
  const options = candidateIntentIds
    .map((id) => CIKKA_KNOWLEDGE_BASE[id]?.shortTitle || id)
    .filter(Boolean);

  const clarifyingQuestions = candidateIntentIds
    .map((id) => CIKKA_KNOWLEDGE_BASE[id]?.title || CIKKA_KNOWLEDGE_BASE[id]?.suggestedQuestions[0])
    .filter(Boolean);

  const text =
    `I want to make sure I give you the exact resolution you need. Could you clarify which of these topics you are inquiring about?\n\n` +
    options.map((opt) => `• **${opt}**`).join('\n') +
    `\n\nTap a suggested question below or tell me a little more!`;

  return {
    text,
    intentId: 'fallback.clarification',
    category: 'fallback',
    confidence: 0.5,
    suggestedQuestions: clarifyingQuestions.slice(0, 3),
    updatedContext: {
      ...context,
      pendingClarification: {
        candidateIntentIds,
        promptText: text,
        options,
      },
    },
  };
}

export function handleDynamicFallback(
  rawQuery: string,
  tokens: string[],
  context: ConversationContext,
  userName?: string
): ChatbotEngineResponse {
  const name = userName && userName !== 'Member' ? userName : 'Member';
  const queryLower = (rawQuery || '').toLowerCase();

  // ── CONCEPT CLUSTER 1: PAYMENTS & CREDIT CARDS ──
  const isPaymentConcept =
    tokens.some((t) => ['card', 'cards', 'bill', 'bills', 'bank', 'due', 'dues', 'cvv', 'hdfc', 'sbi', 'icici', 'axis', 'kotak', 'utr', 'bbps', 'statement', 'debit', 'limit', 'interest', 'apr', 'fine', 'penalty'].includes(t)) ||
    queryLower.includes('credit card') ||
    queryLower.includes('bill pay');

  if (isPaymentConcept) {
    const text =
      `I understand you have a question regarding credit cards and bill payments on Cikka Pay, ${name}.\n\n` +
      `• **Zero Convenience Fee**: Settle any Visa, Mastercard, RuPay, or Amex card bill with 100% zero convenience charges via UPI.\n` +
      `• **Instant BBPS Settlement**: Transactions typically clear in 15–30 minutes, backed by an official 12-digit BBPS UTR.\n` +
      `• **Guaranteed Rewards**: Every payment earns guaranteed CI Points and reward scratch cards.\n\n` +
      `Would you like to check your pending dues or view your payment history?`;

    return {
      text,
      intentId: 'payments.general_guidance',
      category: 'payments',
      confidence: 0.75,
      suggestedQuestions: [
        'What are my pending bills?',
        'How long does a credit card bill payment take to settle?',
        'What payment methods can I use to pay card dues?',
      ],
      actionHook: {
        type: 'navigate',
        screen: 'cards',
        label: 'View Credit Cards →',
      },
      updatedContext: context,
    };
  }

  // ── CONCEPT CLUSTER 2: ORDERS, TRACKING & CIKKA MALL ──
  const isOrderConcept =
    tokens.some((t) => ['order', 'orders', 'parcel', 'package', 'delivery', 'courier', 'track', 'tracking', 'mall', 'item', 'product', 'shipment', 'bluedart', 'delhivery', 'return', 'exchange', 'cancel'].includes(t)) ||
    queryLower.includes('my package') ||
    queryLower.includes('my order');

  if (isOrderConcept) {
    const text =
      `Regarding your inquiry about Cikka Mall and order fulfillment, ${name}:\n\n` +
      `• **Live Courier Tracking**: All orders are shipped via BlueDart, Delhivery, or Shadowfax with real-time GPS tracking.\n` +
      `• **Delivery Timelines**: 2 to 3 business days across metro cities, and 4 to 6 business days nationwide.\n` +
      `• **7-Day Return Policy**: Free doorstep return or replacement for defective, damaged, or wrong-sized items.\n\n` +
      `You can inspect your active shipments directly in the Orders tab!`;

    return {
      text,
      intentId: 'orders.general_guidance',
      category: 'orders',
      confidence: 0.75,
      suggestedQuestions: [
        'Where is my order?',
        'What is Cikka Mall’s return policy?',
        'How can I cancel my order before dispatch?',
      ],
      actionHook: {
        type: 'navigate',
        screen: 'orders',
        label: 'View My Orders →',
      },
      updatedContext: context,
    };
  }

  // ── CONCEPT CLUSTER 3: REWARDS, CI POINTS & WALLET ──
  const isRewardConcept =
    tokens.some((t) => ['point', 'points', 'reward', 'rewards', 'cashback', 'wallet', 'rupee', 'rupees', 'paisa', 'scratch', 'voucher', 'hubble', 'gift'].includes(t)) ||
    queryLower.includes('ci points') ||
    queryLower.includes('earn money');

  if (isRewardConcept) {
    const text =
      `Here is how your rewards and wallet work on Cikka, ${name}:\n\n` +
      `• **CI Points**: Earned on every credit card bill payment, utility recharge, and mall purchase. Apply your points at checkout on Cikka Mall for instant discounts!\n` +
      `• **Wallet Cashback**: Real rupee balance that you can transfer directly to your bank account via UPI with **zero withdrawal fees**.\n` +
      `• **Reward Scratch Cards**: Unlock instant prizes after every successful bill settlement.\n\n` +
      `Would you like to check your balance or withdraw your wallet cashback?`;

    return {
      text,
      intentId: 'rewards.general_guidance',
      category: 'rewards',
      confidence: 0.75,
      suggestedQuestions: [
        'How do I redeem my CI Points?',
        'How to withdraw wallet cashback to my bank via UPI?',
        'When are cashback and CI Points credited?',
      ],
      actionHook: {
        type: 'navigate',
        screen: 'wallet',
        label: 'Open Cikka Wallet →',
      },
      updatedContext: context,
    };
  }

  // ── CONCEPT CLUSTER 4: ACCOUNT, KYC & SECURITY ──
  const isAccountConcept =
    tokens.some((t) => ['profile', 'account', 'phone', 'mobile', 'email', 'number', 'address', 'kyc', 'pan', 'security', 'fingerprint', 'faceid', 'lock', 'password'].includes(t)) ||
    queryLower.includes('app lock') ||
    queryLower.includes('my details');

  if (isAccountConcept) {
    const text =
      `Regarding your account settings and security on Cikka, ${name}:\n\n` +
      `• **Bank-Grade Protection**: 256-bit AES encryption and RBI tokenization safeguard your personal and payment data.\n` +
      `• **Biometric App Lock**: Toggle Fingerprint / Face ID lock in Security Settings to protect your app from unauthorized access.\n` +
      `• **Profile & KYC**: Update your registered phone number, email, or complete your PAN verification for higher limits.\n\n` +
      `You can manage all your settings directly in your Profile!`;

    return {
      text,
      intentId: 'account.general_guidance',
      category: 'account',
      confidence: 0.75,
      suggestedQuestions: [
        'How does biometric app lock work?',
        'Why is PAN verification required for KYC?',
        'How to update registered mobile number?',
      ],
      actionHook: {
        type: 'navigate',
        screen: 'security-settings',
        label: 'Security Settings →',
      },
      updatedContext: context,
    };
  }

  // ── CONCEPT CLUSTER 5: GENERAL CHATBOT COMPREHENSION / AMBASSADOR PERSONA ──
  const text =
    `Hello ${name}! As your dedicated Cikka AI Ambassador, I am here to assist you with every part of your Cikka journey:\n\n` +
    `• **Cikka Pay**: Pay credit card & utility bills with zero convenience fees and instant BBPS confirmation.\n` +
    `• **Cikka Mall**: Shop curated lifestyle brands, track parcels live, and manage returns.\n` +
    `• **Rewards**: Redeem CI Points at checkout or withdraw wallet cashback directly to your bank account.\n` +
    `• **Problem Resolution**: Settle transaction inquiries, report duplicate debits, or speak with our 24/7 concierge.\n\n` +
    `Could you tell me a little more about what you would like to do, or tap one of the suggested topics below?`;

  return {
    text,
    intentId: 'fallback.out_of_domain',
    category: 'fallback',
    confidence: 0.4,
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How do I redeem my CI Points?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Explore Cikka Pay →',
    },
    updatedContext: context,
  };
}

export function handleRepeatedFallback(
  context: ConversationContext,
  userName?: string
): ChatbotEngineResponse {
  const name = userName && userName !== 'Member' ? userName : 'Member';
  const text =
    `I want to make sure you get the exact resolution you deserve without any delay, ${name}.\n\n` +
    `Our **24/7 Priority Support Concierge** is ready to assist you directly with any specific requirement, transaction dispute, or specialized account inquiry. Tap below to connect with our team!`;

  return {
    text,
    intentId: 'support.human_agent',
    category: 'support',
    confidence: 1.0,
    suggestedQuestions: [
      'What if my payment is deducted but bill shows pending?',
      'Where is my order?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Open Support Desk →',
    },
    updatedContext: context,
  };
}
