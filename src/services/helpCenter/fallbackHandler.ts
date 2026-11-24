/**
 * Cikka Help Center - Intelligent Fallback & Disambiguation Handler
 * 
 * Provides graceful recovery for ambiguous queries, low-confidence matches,
 * out-of-domain questions, and seamless human escalation without fake information.
 */

import { CIKKA_KNOWLEDGE_BASE } from './knowledgeBase';
import { ChatbotEngineResponse, ConversationContext } from './types';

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
    `I want to make sure I give you the exact information you need. Could you clarify which topic you are inquiring about?\n\n` +
    options.map((opt, i) => `• ${opt}`).join('\n') +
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

export function handleOutOfDomain(context: ConversationContext): ChatbotEngineResponse {
  const text =
    `I am Cikka's dedicated customer support assistant. I can help you with:\n\n` +
    `• Credit Card Bill Payments & BBPS Settlement\n` +
    `• Redeeming & Earning CI Points\n` +
    `• Cikka Mall Orders, Tracking & Returns\n` +
    `• Reward Store Gift Cards & Validity\n` +
    `• 256-bit Security & Biometric App Lock\n\n` +
    `Please ask any question related to Cikka or tap one of the common topics below!`;

  return {
    text,
    intentId: 'fallback.out_of_domain',
    category: 'fallback',
    confidence: 0.2,
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'When are cashback and CI Points credited?',
      'How do I redeem my CI Points?',
      'How do I speak with a human support agent?',
    ],
    updatedContext: context,
  };
}

export function handleRepeatedFallback(context: ConversationContext): ChatbotEngineResponse {
  const text =
    `I apologize, but I wasn't able to find a direct answer in our Help Center documentation for your query.\n\n` +
    `Would you like to connect with a human support specialist from our 24/7 Concierge team? Tap below to open our Support Desk.`;

  return {
    text,
    intentId: 'support.human_agent',
    category: 'support',
    confidence: 1.0,
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'Payment deducted but order failed?',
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
