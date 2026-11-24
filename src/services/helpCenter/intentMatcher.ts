/**
 * Cikka Help Center - Multi-Factor Intent Matcher & Follow-Up Solver
 * 
 * Deterministically resolves queries to domain intents using:
 * 1. Contextual follow-up recognition (resolving "how long?", "why?", "what about cancellation?")
 * 2. Exact and near-phrase matching
 * 3. High-priority domain disambiguation
 * 4. Multi-factor weighted keyword scoring with typo tolerance
 * 5. Ambiguity detection for clarification prompts
 */

import { CIKKA_INTENT_REGISTRY } from './intentRegistry';
import { isFuzzyMatch, normalizeQuery, STOP_WORDS } from './textNormalizer';
import { ConversationContext, MatchScoreResult } from './types';

// Elliptic follow-up patterns that depend on active conversation context
const CONTEXTUAL_FOLLOW_UPS: [RegExp, string][] = [
  [/^(?:how\s+long(?:\s+does\s+it\s+take)?|timeline|duration|kitna\s+time(?:\s+lagega)?)\??$/i, 'how long'],
  [/^(?:why(?:\s+so)?|reason(?:\s+kya\s+hai)?|kyu)\??$/i, 'why'],
  [/^(?:what\s+about\s+cancellation|can\s+i\s+cancel|cancel\s+hoga\s+kya)\??$/i, 'cancel'],
  [/^(?:what\s+about\s+my\s+money|and\s+my\s+money|paise\s+ka\s+kya)\??$/i, 'my money'],
  [/^(?:what\s+if\s+it\s+fails|fail\s+hua\s+to)\??$/i, 'what if it fails'],
  [/^(?:what\s+to\s+do|ab\s+kya\s+kare)\??$/i, 'what to do'],
];

export function matchUserIntent(
  query: string,
  context?: ConversationContext
): MatchScoreResult {
  const { cleaned, translated, tokens } = normalizeQuery(query);

  if (!cleaned) {
    return {
      intentId: 'smalltalk.greeting',
      category: 'smalltalk',
      confidence: 1.0,
      matchType: 'fallback',
      matchedKeywords: [],
    };
  }

  // ── STAGE 1: CONTEXTUAL FOLLOW-UP RESOLVER ──
  if (context?.lastIntentId) {
    for (const [regex, cue] of CONTEXTUAL_FOLLOW_UPS) {
      if (regex.test(cleaned) || regex.test(translated)) {
        // Resolve under previous intent's domain
        return {
          intentId: context.lastIntentId,
          category: context.lastCategory || 'payments',
          confidence: 0.95,
          matchType: 'contextual',
          matchedKeywords: [cue],
        };
      }
    }
  }

  // ── STAGE 1.5: HIGH-PRIORITY AMBASSADOR & PERSONAL USER QUERIES ──

  // Rule 1: Ambassador Capabilities & Persona Introduction
  const isCapabilityQuery =
    cleaned === 'what u can do' ||
    cleaned === 'what can you do' ||
    cleaned.includes('what u can do') ||
    cleaned.includes('what can you do') ||
    cleaned.includes('what do you do') ||
    cleaned.includes('who are you') ||
    cleaned.includes('kya kar sakte ho') ||
    cleaned.includes('tum kya kar sakte') ||
    cleaned.includes('aap kya kar sakte') ||
    cleaned.includes('how can you help') ||
    cleaned.includes('your capabilities') ||
    cleaned.includes('features of this bot') ||
    cleaned.includes('what help can i get');
  if (isCapabilityQuery) {
    return {
      intentId: 'ambassador.capabilities',
      category: 'smalltalk',
      confidence: 0.99,
      matchType: 'phrase',
      matchedKeywords: ['ambassador_capabilities'],
    };
  }

  // Rule 2: Frustration, anger, scam, fraud escalation
  const isFrustrated =
    cleaned.includes('fraud') ||
    cleaned.includes('scam') ||
    cleaned.includes('cheater') ||
    cleaned.includes('loot liya') ||
    cleaned.includes('chor') ||
    cleaned.includes('bakwas') ||
    cleaned.includes('worst app') ||
    cleaned.includes('worst service') ||
    cleaned.includes('money lost') ||
    cleaned.includes('chutiya') ||
    cleaned.includes('stole my money') ||
    cleaned.includes('useless bot') ||
    cleaned.includes('very angry') ||
    cleaned.includes('cheat company') ||
    (cleaned.includes('wapas') && (cleaned.includes('paisa') || cleaned.includes('paise') || cleaned.includes('money')));
  if (isFrustrated) {
    return {
      intentId: 'user.frustration_escalate',
      category: 'support',
      confidence: 0.99,
      matchType: 'phrase',
      matchedKeywords: ['frustration_escalation'],
    };
  }

  // Rule 3: Personal active orders and shipment tracking
  const isPersonalOrder =
    cleaned.includes('my order') ||
    cleaned.includes('mera order') ||
    cleaned.includes('track order') ||
    cleaned.includes('track my order') ||
    cleaned.includes('track my package') ||
    cleaned.includes('order status') ||
    cleaned.includes('kaha pahucha') ||
    cleaned.includes('delivery kab') ||
    cleaned.includes('my parcel') ||
    cleaned.includes('mera parcel') ||
    cleaned.includes('order tracking') ||
    cleaned.includes('my package') ||
    cleaned.includes('where is my order') ||
    cleaned.includes('where is my package') ||
    cleaned.includes('where is my shipment');
  if (isPersonalOrder) {
    return {
      intentId: 'user.active_orders',
      category: 'orders',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['personal_orders'],
    };
  }

  // Rule 4: Personal credit card dues and pending bills
  const isPersonalBill =
    cleaned.includes('my bill') ||
    cleaned.includes('pending bill') ||
    cleaned.includes('my due') ||
    cleaned.includes('my dues') ||
    cleaned.includes('card due') ||
    cleaned.includes('card dues') ||
    cleaned.includes('bills to pay') ||
    cleaned.includes('kitna bill') ||
    cleaned.includes('bill due') ||
    cleaned.includes('mera bill') ||
    cleaned.includes('due amount') ||
    cleaned.includes('any pending bill') ||
    cleaned.includes('any bills pending') ||
    cleaned.includes('pending dues') ||
    cleaned.includes('what are my pending bills') ||
    cleaned.includes('what are my bills');
  if (isPersonalBill) {
    return {
      intentId: 'user.pending_bills',
      category: 'payments',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['personal_bills'],
    };
  }

  // Rule 5: Personal rewards and wallet balance
  const isPersonalReward =
    cleaned.includes('my points') ||
    cleaned.includes('my balance') ||
    cleaned.includes('mera balance') ||
    cleaned.includes('how many points') ||
    cleaned.includes('my cashback') ||
    cleaned.includes('wallet balance') ||
    cleaned.includes('kitna paisa') ||
    cleaned.includes('points balance') ||
    cleaned.includes('kitne points') ||
    cleaned.includes('my ci points') ||
    cleaned.includes('how many ci points') ||
    cleaned.includes('points kitne hai');
  if (isPersonalReward) {
    return {
      intentId: 'user.reward_balance',
      category: 'rewards',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['personal_rewards'],
    };
  }

  // Rule 6: Personal shopping cart
  const isPersonalCart =
    cleaned.includes('my cart') ||
    cleaned.includes('in my cart') ||
    cleaned.includes('cart me') ||
    cleaned.includes('view cart') ||
    cleaned.includes('check cart') ||
    cleaned.includes('cart status') ||
    cleaned.includes('cart items') ||
    cleaned.includes('what is in my cart');
  if (isPersonalCart) {
    return {
      intentId: 'user.cart_status',
      category: 'orders',
      confidence: 0.95,
      matchType: 'phrase',
      matchedKeywords: ['personal_cart'],
    };
  }

  // Rule 7: Personal profile & account details
  const isPersonalProfile =
    cleaned.includes('my profile') ||
    cleaned.includes('my account') ||
    cleaned.includes('my registered') ||
    cleaned.includes('my phone') ||
    cleaned.includes('my mobile') ||
    cleaned.includes('mera phone') ||
    cleaned.includes('mera number') ||
    cleaned.includes('my email') ||
    cleaned.includes('my kyc');
  if (isPersonalProfile) {
    return {
      intentId: 'user.account_profile',
      category: 'account',
      confidence: 0.95,
      matchType: 'phrase',
      matchedKeywords: ['personal_profile'],
    };
  }

  // Rule 8: Recommendations on maximizing rewards
  const isMaximizeRewards =
    cleaned.includes('earn more') ||
    cleaned.includes('maximize') ||
    cleaned.includes('points kaise badhaye') ||
    cleaned.includes('best offers for me') ||
    cleaned.includes('recommend deals') ||
    cleaned.includes('how to get maximum cashback');
  if (isMaximizeRewards) {
    return {
      intentId: 'user.recommend_rewards',
      category: 'rewards',
      confidence: 0.95,
      matchType: 'phrase',
      matchedKeywords: ['recommend_rewards'],
    };
  }

  // ── STAGE 2: EXACT & HIGH-CONFIDENCE PHRASE MATCH ──
  for (const def of CIKKA_INTENT_REGISTRY) {
    for (const phrase of def.phrases) {
      const normPhrase = phrase.toLowerCase().trim();
      if (
        cleaned === normPhrase ||
        translated === normPhrase ||
        (cleaned.length > 12 && normPhrase.includes(cleaned)) ||
        (normPhrase.length > 12 && cleaned.includes(normPhrase))
      ) {
        return {
          intentId: def.id,
          category: def.category,
          confidence: 1.0,
          matchType: 'exact',
          matchedKeywords: [phrase],
        };
      }
    }
  }

  // ── STAGE 3: HIGH-PRIORITY DOMAIN DISAMBIGUATION RULES ──

  // Rule A: Cashback crediting vs Points redemption
  const mentionsCashback =
    cleaned.includes('cashback') ||
    cleaned.includes('credited') ||
    (cleaned.includes('when') && cleaned.includes('point')) ||
    cleaned.includes('points kab') ||
    cleaned.includes('cashback kab');
  const mentionsRedeem =
    cleaned.includes('redeem') ||
    cleaned.includes('use point') ||
    cleaned.includes('spend point') ||
    cleaned.includes('use points') ||
    cleaned.includes('points kaise use') ||
    cleaned.includes('apply point');

  if (mentionsCashback && !mentionsRedeem) {
    return {
      intentId: 'rewards.crediting_timeline',
      category: 'rewards',
      confidence: 0.92,
      matchType: 'phrase',
      matchedKeywords: ['cashback_disambiguation'],
    };
  }

  if (mentionsRedeem && !mentionsCashback) {
    return {
      intentId: 'rewards.redeem_points',
      category: 'rewards',
      confidence: 0.92,
      matchType: 'phrase',
      matchedKeywords: ['redeem_disambiguation'],
    };
  }

  // Rule B: Failed transaction vs Bill settlement
  const mentionsDeduction =
    cleaned.includes('deducted') ||
    cleaned.includes('debited') ||
    cleaned.includes('kat gaye') ||
    cleaned.includes('kat gaya') ||
    cleaned.includes('failed') ||
    cleaned.includes('fail') ||
    cleaned.includes('cut');

  const mentionsTwice =
    cleaned.includes('twice') ||
    cleaned.includes('double') ||
    cleaned.includes('two times') ||
    cleaned.includes('do bar') ||
    cleaned.includes('2 bar');

  if (mentionsDeduction && mentionsTwice) {
    return {
      intentId: 'payments.duplicate_debit',
      category: 'payments',
      confidence: 0.95,
      matchType: 'phrase',
      matchedKeywords: ['duplicate_debit_rule'],
    };
  }

  if (mentionsDeduction && !mentionsTwice && (cleaned.includes('bill') || cleaned.includes('payment') || cleaned.includes('money') || cleaned.includes('order'))) {
    return {
      intentId: 'payments.failed_transaction',
      category: 'payments',
      confidence: 0.93,
      matchType: 'phrase',
      matchedKeywords: ['failed_transaction_rule'],
    };
  }

  // Rule C: Gift card refund vs Mall order return
  if (
    (cleaned.includes('gift card') || cleaned.includes('voucher')) &&
    (cleaned.includes('refund') || cleaned.includes('cancel'))
  ) {
    return {
      intentId: 'rewards.gift_card_refund',
      category: 'rewards',
      confidence: 0.92,
      matchType: 'phrase',
      matchedKeywords: ['gift_card_refund_rule'],
    };
  }

  // ── STAGE 4: MULTI-FACTOR WEIGHTED SCORING ENGINE ──
  const candidates: {
    intentId: string;
    category: any;
    score: number;
    matchedKeywords: string[];
  }[] = [];

  for (const def of CIKKA_INTENT_REGISTRY) {
    let score = 0;
    const matchedKws: string[] = [];

    // 1. Strong keywords match (weight: 35)
    for (const kw of def.strongKeywords) {
      const lowerKw = kw.toLowerCase();
      if (cleaned.includes(lowerKw) || translated.includes(lowerKw)) {
        score += 35;
        matchedKws.push(kw);
      } else {
        // Fuzzy token match for strong keywords
        for (const token of tokens) {
          if (isFuzzyMatch(token, lowerKw)) {
            score += 24;
            matchedKws.push(`${token}~${kw}`);
            break;
          }
        }
      }
    }

    // 2. Normal keywords match (weight: 8)
    for (const kw of def.normalKeywords) {
      const lowerKw = kw.toLowerCase();
      if (tokens.includes(lowerKw)) {
        score += 8;
        matchedKws.push(kw);
      }
    }

    // 3. Question Token Overlap (weight: 15)
    for (const phrase of def.phrases) {
      const pTokens = phrase.toLowerCase().split(/\s+/).filter((t) => !STOP_WORDS.has(t));
      let overlap = 0;
      for (const token of tokens) {
        if (!STOP_WORDS.has(token) && pTokens.includes(token)) {
          overlap++;
        }
      }
      if (overlap >= 2) {
        score += overlap * 12;
      }
    }

    // 4. Conversation Category Boost (weight: 10 if same topic as previous turn)
    if (context?.lastCategory && def.category === context.lastCategory) {
      score += 10;
    }

    // Priority bonus (0 to 10 points scaled)
    score += Math.round(def.priority / 10);

    if (score > 0) {
      candidates.push({
        intentId: def.id,
        category: def.category,
        score,
        matchedKeywords: matchedKws,
      });
    }
  }

  // Sort descending by score
  candidates.sort((a, b) => b.score - a.score);

  // No intent reached minimum threshold
  if (candidates.length === 0 || candidates[0].score < 18) {
    return {
      intentId: 'fallback.general',
      category: 'fallback',
      confidence: 0,
      matchType: 'fallback',
      matchedKeywords: [],
    };
  }

  const top = candidates[0];
  const confidence = Math.min(top.score / 70, 0.98);

  // Check for ambiguous tie (top 2 close candidates)
  if (candidates.length >= 2 && candidates[1].score >= 25) {
    const diff = top.score - candidates[1].score;
    if (diff <= 6 && top.category !== candidates[1].category) {
      return {
        intentId: top.intentId,
        category: top.category,
        confidence,
        matchType: 'scored',
        matchedKeywords: top.matchedKeywords,
        isClarificationNeeded: true,
        candidateIntents: [top.intentId, candidates[1].intentId],
      };
    }
  }

  return {
    intentId: top.intentId,
    category: top.category,
    confidence,
    matchType: 'scored',
    matchedKeywords: top.matchedKeywords,
  };
}
