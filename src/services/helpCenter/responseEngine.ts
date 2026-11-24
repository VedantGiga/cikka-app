/**
 * Cikka Help Center - Predefined Response Generation Engine
 * 
 * Assembles natural, helpful, context-rich answers from the knowledge base,
 * selects conversational variations, links actionable next steps,
 * and attaches smart follow-up suggestion pills.
 */

import { handleClarification, handleDynamicFallback, handleRepeatedFallback } from './fallbackHandler';
import { CIKKA_KNOWLEDGE_BASE } from './knowledgeBase';
import {
  ActionHook,
  ChatbotEngineResponse,
  ConversationContext,
  MatchScoreResult,
  UserLiveSnapshot,
} from './types';
import { recordBotTurn } from './conversationManager';

// ── AMBASSADOR DYNAMIC RESPONSE HANDLERS ──

function handleCapabilitiesResponse(
  userName: string,
  _userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const text = `Hello ${memberName}! I am your personal Cikka AI Ambassador. I manage your entire Cikka journey and assist you directly with:\n\n• **Cikka Pay**: Check real-time credit card dues, statement deadlines, and settle bills with zero convenience charges via UPI.\n• **Cikka Mall**: Track your orders with live courier updates, inspect your cart, and manage returns & exchanges.\n• **Rewards & Savings**: Monitor your live CI Points balance, withdrawable cashback, and get personalized recommendations to maximize earnings.\n• **Instant Problem Resolution**: Investigate transaction statuses, clarify RBI-mandated auto-reversals, and escalate priority issues directly.\n\nAsk me anything like "What are my pending bills?", "Where is my order?", or "How many points do I have?" to get started!`;

  return {
    text,
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How many CI Points do I have?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Explore Cikka Pay →',
    },
  };
}

function handlePendingBillsResponse(
  userName: string,
  userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const cards = userSnapshot?.cards;

  if (cards && cards.length > 0) {
    const cardsWithDues = cards.filter((c) => {
      const due = Number(c.totalDue ?? (c as any).dueAmount ?? 0);
      const isPaid = (c.billStatus || '').toLowerCase().includes('paid');
      return due > 0 && !isPaid;
    });

    if (cardsWithDues.length > 0) {
      const cardLines = cardsWithDues
        .map((c) => {
          const due = Number(c.totalDue ?? (c as any).dueAmount ?? 0);
          const dueStr = due > 0 ? `₹${due.toLocaleString('en-IN')}` : 'Due Pending';
          const dateStr = c.dueDate ? `due on ${c.dueDate}` : 'due soon';
          return `• **${c.bankName} (•••• ${c.last4})**: ${dueStr} (${dateStr})`;
        })
        .join('\n');

      const primary = cardsWithDues[0];
      const primaryDue = Number(primary.totalDue ?? (primary as any).dueAmount ?? 0);
      const btnLabel =
        cardsWithDues.length === 1 && primaryDue > 0
          ? `Pay ${primary.bankName} Bill (₹${primaryDue.toLocaleString('en-IN')}) →`
          : 'View All Cards & Pay →';

      return {
        text: `Here is the current status of your credit card bills, ${memberName}:\n\n${cardLines}\n\nYou can settle your dues seamlessly via any UPI app with zero convenience charges and earn guaranteed CI Points & cashback upon settlement!`,
        suggestedQuestions: [
          'What payment methods can I use to pay card dues?',
          'How long does a credit card bill payment take to settle?',
          'When are cashback and CI Points credited?',
        ],
        actionHook: {
          type: 'navigate',
          screen: 'cards',
          params: cardsWithDues.length === 1 ? { cardId: primary.id } : undefined,
          label: btnLabel,
        },
      };
    } else {
      const cardNames = cards.map((c) => `${c.bankName} (•••• ${c.last4})`).join(', ');
      return {
        text: `Good news, ${memberName}! You have zero pending credit card dues right now. All your linked cards (${cardNames}) are fully cleared.\n\nYour next monthly billing statement has not been generated yet. Keep paying on time with Cikka Pay to maintain a top-tier credit score and earn rewards!`,
        suggestedQuestions: [
          'Where is my order?',
          'How many CI Points do I have?',
          'How can I earn more rewards?',
        ],
        actionHook: {
          type: 'navigate',
          screen: 'cards',
          label: 'Manage Saved Cards →',
        },
      };
    }
  }

  return {
    text: `You haven't linked any credit cards to Cikka yet, ${memberName}.\n\nLink your Visa, Mastercard, or RuPay credit card to automatically track statement due dates, avoid late payment penalties, and settle your bills via UPI with zero convenience fees while earning CI Points and cashback!`,
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'How is my financial and card information protected?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'add-card',
      label: 'Link Credit Card Now →',
    },
  };
}

function handleActiveOrdersResponse(
  userName: string,
  userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const orders = userSnapshot?.orders;

  if (orders && orders.length > 0) {
    const activeOrders = orders.filter((o) =>
      ['PENDING', 'PACKED', 'SHIPPED'].includes(o.status.toUpperCase())
    );

    if (activeOrders.length > 0) {
      const topOrder = activeOrders[0];
      const courierDisplay = topOrder.courier || 'Express Delivery';
      const trackingLine = topOrder.trackingNumber ? `\n• **Tracking No**: ${topOrder.trackingNumber}` : '';
      const statusTitle = topOrder.statusText || topOrder.status;

      return {
        text: `Here is your active Cikka Mall order, ${memberName}:\n\n• **Product**: ${topOrder.title}\n• **Status**: **${statusTitle}**\n• **Courier**: ${courierDisplay}${trackingLine}\n• **Order Placed**: ${topOrder.date}\n\nYour package is moving as scheduled through our verified logistics network. You can inspect live milestone tracking directly.`,
        suggestedQuestions: [
          'Can I cancel an order after placing it?',
          'What if I receive a damaged product from Cikka Mall?',
          'What is the return and replacement policy?',
        ],
        actionHook: {
          type: 'navigate',
          screen: 'orders',
          params: { orderId: topOrder.id },
          label: 'Track Order Details →',
        },
      };
    } else {
      const latestOrder = orders[0];
      const deliveredStr = latestOrder.deliveredDate || latestOrder.date;
      return {
        text: `Your recent order **${latestOrder.title}** was ${latestOrder.status.toLowerCase()} on ${deliveredStr}. You do not have any active packages in transit right now.\n\nWould you like to explore new arrivals or check today's member deals on Cikka Mall?`,
        suggestedQuestions: [
          'What is the return and replacement policy?',
          'How do I redeem my CI Points?',
          'What are my pending bills?',
        ],
        actionHook: {
          type: 'navigate',
          screen: 'orders',
          label: 'View Order History →',
        },
      };
    }
  }

  return {
    text: `You haven't placed any orders on Cikka Mall yet, ${memberName}.\n\nBrowse thousands of handpicked gadgets, fashion, and everyday essentials with member-exclusive discounts, verified courier delivery, and instant cashback credited straight to your wallet upon delivery!`,
    suggestedQuestions: [
      'What payment methods can I use on Cikka Mall?',
      'How do I redeem my CI Points?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'mall',
      label: 'Explore Cikka Mall →',
    },
  };
}

function handleRewardBalanceResponse(
  userName: string,
  userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const ciPoints = userSnapshot?.wallet?.ciPoints ?? 0;
  const cashRupees = userSnapshot?.wallet?.cashRupees ?? 0;
  const lifetimePoints = userSnapshot?.wallet?.lifetimeEarnedPoints ?? 0;

  const lifetimeLine =
    lifetimePoints > 0 ? `\n• **Lifetime CI Points Earned**: ${lifetimePoints.toLocaleString('en-IN')}` : '';

  // INVARIANT: Never disclose conversion rate or ratio of CI Points
  const text = `Here is your live Cikka Rewards portfolio, ${memberName}:\n\n• **CI Points**: **${ciPoints.toLocaleString('en-IN')}** Available\n• **Withdrawable Cashback**: **₹${cashRupees.toLocaleString('en-IN')}**${lifetimeLine}\n\nYou can apply your CI Points for instant discounts at checkout on Cikka Mall, or transfer your withdrawable cashback directly to your bank account via UPI with zero fees.`;

  return {
    text,
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'When are cashback and CI Points credited?',
      'How can I earn more rewards?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Open Rewards Wallet →',
    },
  };
}

function handleCartStatusResponse(
  userName: string,
  userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const count = userSnapshot?.cart?.itemCount ?? 0;
  const wishlistCount = userSnapshot?.wishlistCount ?? 0;

  if (count > 0) {
    return {
      text: `You have **${count} ${count === 1 ? 'item' : 'items'}** waiting in your Cikka Mall cart, ${memberName}.\n\nComplete checkout to secure limited-quantity stock and earn guaranteed CI Points and cashback upon delivery!`,
      suggestedQuestions: [
        'What payment methods can I use on Cikka Mall?',
        'How do I redeem my CI Points?',
        'Where is my order?',
      ],
      actionHook: {
        type: 'navigate',
        screen: 'mall-checkout',
        label: 'Proceed to Checkout →',
      },
    };
  }

  const wishlistNote =
    wishlistCount > 0
      ? `\n\nHowever, you have **${wishlistCount} saved ${wishlistCount === 1 ? 'item' : 'items'}** in your wishlist ready to be added!`
      : '\n\nBrowse trending gadgets, apparel, and lifestyle items with verified member discounts.';

  return {
    text: `Your Cikka Mall cart is currently empty, ${memberName}.${wishlistNote}`,
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How many CI Points do I have?',
    ],
    actionHook: {
      type: 'navigate',
      screen: wishlistCount > 0 ? 'wishlist' : 'mall',
      label: wishlistCount > 0 ? 'View Wishlist →' : 'Browse Cikka Mall →',
    },
  };
}

function handleAccountProfileResponse(
  userName: string,
  userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const rawPhone = userSnapshot?.user?.phone || '';
  const maskedPhone =
    rawPhone.length >= 10
      ? rawPhone.slice(0, 2) + '******' + rawPhone.slice(-2)
      : 'Verified on this device';

  const text = `Here are your verified Cikka account details, ${memberName}:\n\n• **Member Name**: ${memberName}\n• **Registered Mobile**: ${maskedPhone}\n• **Account Security**: 256-bit Bank Grade Encryption & Biometric Protection\n• **Account Status**: Verified Active\n\nYour personal, financial, and card information is strictly safeguarded according to RBI and NPCI standards. You can manage your security settings, addresses, and notifications in Profile Settings.`;

  return {
    text,
    suggestedQuestions: [
      'How do I update my profile details?',
      'How do I manage my saved credit cards?',
      'How is my financial and card information protected?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Open Profile Settings →',
    },
  };
}

function handleFrustrationEscalateResponse(
  userName: string,
  _userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const text = `I completely understand your frustration, ${memberName}, and I sincerely apologize for the inconvenience you are facing. Please rest assured: **your money is 100% safe**.\n\nEvery transaction on Cikka is routed through RBI-authorized BBPS and NPCI banking gateways:\n1. **Zero Money Loss Guarantee**: If an amount was debited from your bank but the bill or order did not update immediately, the banking network automatically triggers an **auto-reversal**.\n2. **Bank SLA Timeline**: The funds are credited back to your original payment source within **2 to 4 business days** with an official bank UTR reference.\n3. **Priority Support Desk**: If you need an immediate check or a priority ticket raised, our dedicated resolution team is ready to step in right away.`;

  return {
    text,
    suggestedQuestions: [
      'What if my payment is deducted but bill shows pending?',
      'How long does a credit card bill payment take to settle?',
      'What if I have an urgent issue or need human support?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Open Priority Support Desk →',
    },
  };
}

function handleRecommendRewardsResponse(
  userName: string,
  _userSnapshot?: UserLiveSnapshot
): { text: string; actionHook: ActionHook; suggestedQuestions: string[] } {
  const memberName = userName && userName !== 'Member' ? userName : 'Member';
  const text = `Here is how you can maximize your CI Points and cashback earnings on Cikka, ${memberName}:\n\n1. **Credit Card Bill Payments via Cikka Pay**:\nAlways settle your monthly credit card statements on Cikka Pay via UPI. You get zero convenience charges and earn guaranteed CI Points and reward scratch cards on every payment.\n\n2. **Curated Shopping on Cikka Mall**:\nShop verified electronics, fashion, and lifestyle items. Every completed order credits instant cashback straight into your wallet balance.\n\n3. **Redeem CI Points at Checkout**:\nApply your CI Points directly at checkout on Cikka Mall for instant discounts on your cart.\n\nWould you like to explore active deals or check your rewards?`;

  return {
    text,
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'When are cashback and CI Points credited?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'mall',
      label: 'Explore Today’s Offers →',
    },
  };
}

export function handleAmbassadorPersonalResponse(
  match: MatchScoreResult,
  context: ConversationContext,
  userName?: string,
  userSnapshot?: UserLiveSnapshot
): ChatbotEngineResponse | null {
  const name = userName || 'Member';
  let result: { text: string; actionHook: ActionHook; suggestedQuestions: string[] } | null = null;

  switch (match.intentId) {
    case 'ambassador.capabilities':
      result = handleCapabilitiesResponse(name, userSnapshot);
      break;
    case 'user.pending_bills':
      result = handlePendingBillsResponse(name, userSnapshot);
      break;
    case 'user.active_orders':
      result = handleActiveOrdersResponse(name, userSnapshot);
      break;
    case 'user.reward_balance':
      result = handleRewardBalanceResponse(name, userSnapshot);
      break;
    case 'user.cart_status':
      result = handleCartStatusResponse(name, userSnapshot);
      break;
    case 'user.account_profile':
      result = handleAccountProfileResponse(name, userSnapshot);
      break;
    case 'user.frustration_escalate':
      result = handleFrustrationEscalateResponse(name, userSnapshot);
      break;
    case 'user.recommend_rewards':
      result = handleRecommendRewardsResponse(name, userSnapshot);
      break;
    default:
      return null;
  }

  return {
    text: result.text,
    intentId: match.intentId,
    category: match.category,
    confidence: match.confidence,
    suggestedQuestions: result.suggestedQuestions.slice(0, 3),
    actionHook: result.actionHook,
    updatedContext: recordBotTurn(context, result.text, match.intentId, match.category),
  };
}

export function generateResponse(
  match: MatchScoreResult,
  context: ConversationContext,
  userName?: string,
  userSnapshot?: UserLiveSnapshot
): ChatbotEngineResponse {
  // 0. High-Priority Dynamic AI Ambassador Response
  if (match.intentId.startsWith('user.') || match.intentId === 'ambassador.capabilities') {
    const ambassadorResponse = handleAmbassadorPersonalResponse(match, context, userName, userSnapshot);
    if (ambassadorResponse) {
      return ambassadorResponse;
    }
  }

  // 1. Ambiguous multi-category query -> Clarification prompt
  if (match.isClarificationNeeded && match.candidateIntents && match.candidateIntents.length >= 2) {
    return handleClarification(match.candidateIntents, context);
  }

  // 2. Fallback / Unrecognized query
  if (match.matchType === 'fallback' || match.intentId === 'fallback.general') {
    const lastBotTurn = context.history
      .filter((t) => t.role === 'bot')
      .slice(-1)[0];

    const lastUserTurn = context.history
      .filter((t) => t.role === 'user')
      .slice(-1)[0];

    if (lastBotTurn && lastBotTurn.category === 'fallback') {
      const resp = handleRepeatedFallback(context, userName);
      return {
        ...resp,
        updatedContext: recordBotTurn(context, resp.text, resp.intentId, resp.category),
      };
    }

    const resp = handleDynamicFallback(
      lastUserTurn?.text || '',
      match.matchedKeywords || [],
      context,
      userName
    );
    return {
      ...resp,
      updatedContext: recordBotTurn(context, resp.text, resp.intentId, resp.category),
    };
  }

  // 3. Known Intent Match
  const item = CIKKA_KNOWLEDGE_BASE[match.intentId];
  if (!item) {
    const lastUserTurn = context.history
      .filter((t) => t.role === 'user')
      .slice(-1)[0];

    const resp = handleDynamicFallback(
      lastUserTurn?.text || '',
      match.matchedKeywords || [],
      context,
      userName
    );
    return {
      ...resp,
      updatedContext: recordBotTurn(context, resp.text, resp.intentId, resp.category),
    };
  }

  let answerText = '';

  // Check if this was an elliptic follow-up query with a specific follow-up answer
  if (match.matchType === 'contextual' && match.matchedKeywords.length > 0 && item.contextualFollowUps) {
    const cue = match.matchedKeywords[0];
    const followUpAnswer = item.contextualFollowUps[cue];
    if (followUpAnswer) {
      answerText = followUpAnswer;
    }
  }

  // Standard response variation
  if (!answerText) {
    const variationCount = item.responses.length;
    const selectedIdx = context.turnCount % variationCount;
    answerText = item.responses[selectedIdx];
  }

  // Personalize greeting if user name is available
  if (match.intentId === 'smalltalk.greeting' && userName && userName !== 'Member') {
    answerText = `Hello ${userName}! How can I assist you with your Cikka payments, mall orders, or rewards today?`;
  }

  // Compile response & record state
  const response: ChatbotEngineResponse = {
    text: answerText,
    intentId: item.intentId,
    category: item.category,
    confidence: match.confidence,
    suggestedQuestions: item.suggestedQuestions.slice(0, 3),
    actionHook: item.actionHook,
    updatedContext: recordBotTurn(context, answerText, item.intentId, item.category),
  };

  return response;
}
