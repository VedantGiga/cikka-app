/**
 * Cikka Help Center - Multi-Factor Intent Matcher & Follow-Up Solver
 * 
 * Deterministically resolves queries to domain intents using:
 * 1. Contextual follow-up recognition (resolving "how long?", "why?", "what about cancellation?")
 * 2. High-priority Ambassador persona, live user snapshots & casual conversational greetings
 * 3. Exact and near-phrase matching
 * 4. High-priority domain disambiguation rules
 * 5. Multi-factor weighted keyword scoring with typo tolerance
 * 6. Ambiguity detection for clarification prompts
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

  // ── STAGE 1.5: HIGH-PRIORITY AMBASSADOR, USER SNAPSHOTS & CASUAL CONVERSATION ──

  // 1. Casual Greetings & Slang (e.g. "wassup", "waasuo", "sup", "yo", "kaisa hai", "hello", "hi")
  const isGreetingWord =
    cleaned === 'hi' ||
    cleaned === 'hello' ||
    cleaned === 'hey' ||
    cleaned === 'wassup' ||
    cleaned === 'waasuo' ||
    cleaned === 'waasup' ||
    cleaned === 'wazup' ||
    cleaned === 'wazzup' ||
    cleaned === 'wassa' ||
    cleaned === 'sup' ||
    cleaned === 'yo' ||
    cleaned === 'yoo' ||
    cleaned === 'yooo' ||
    cleaned === 'namaste' ||
    cleaned === 'namaskar' ||
    cleaned === 'pranam' ||
    cleaned.includes('wassup') ||
    cleaned.includes('hello wassup') ||
    cleaned.startsWith('hi ') ||
    cleaned.startsWith('hello ') ||
    cleaned.startsWith('hey ') ||
    cleaned.includes('kaisa hai') ||
    cleaned.includes('kaise ho') ||
    cleaned.includes('kya haal');

  if (isGreetingWord) {
    if (
      cleaned.includes('kaisa hai') ||
      cleaned.includes('kaise ho') ||
      cleaned.includes('how are you') ||
      cleaned.includes('how r u') ||
      cleaned.includes('kya chal raha')
    ) {
      return {
        intentId: 'smalltalk.how_are_you',
        category: 'smalltalk',
        confidence: 0.98,
        matchType: 'phrase',
        matchedKeywords: ['how_are_you'],
      };
    }

    return {
      intentId: 'smalltalk.greeting',
      category: 'smalltalk',
      confidence: 0.99,
      matchType: 'phrase',
      matchedKeywords: ['greeting'],
    };
  }

  // 2. Casual Well-being / "How are you"
  const isHowAreYou =
    cleaned.includes('how are you') ||
    cleaned.includes('how r u') ||
    cleaned.includes('how is it going') ||
    cleaned.includes('kaisa hai tu') ||
    cleaned.includes('sab badhiya') ||
    cleaned.includes('kya chal raha');
  if (isHowAreYou) {
    return {
      intentId: 'smalltalk.how_are_you',
      category: 'smalltalk',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['how_are_you'],
    };
  }

  // 3. Gratitude
  const isGratitude =
    cleaned.includes('thank you') ||
    cleaned.includes('thanks') ||
    cleaned === 'thx' ||
    cleaned === 'ty' ||
    cleaned.includes('dhanyawad') ||
    cleaned.includes('shukriya');
  if (isGratitude) {
    return {
      intentId: 'smalltalk.gratitude',
      category: 'smalltalk',
      confidence: 0.99,
      matchType: 'phrase',
      matchedKeywords: ['gratitude'],
    };
  }

  // 4. Compliments & Positive Feedback
  const isCompliment =
    cleaned.includes('love cikka') ||
    cleaned.includes('great app') ||
    cleaned.includes('awesome app') ||
    cleaned.includes('mast app') ||
    cleaned.includes('smart bot') ||
    cleaned.includes('best app') ||
    cleaned.includes('super app') ||
    cleaned.includes('you are great') ||
    cleaned.includes('you are awesome');
  if (isCompliment) {
    return {
      intentId: 'smalltalk.compliment',
      category: 'smalltalk',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['compliment'],
    };
  }

  // 5. Farewell / Sign-off
  const isFarewell =
    cleaned === 'bye' ||
    cleaned === 'goodbye' ||
    cleaned === 'see you' ||
    cleaned === 'good night' ||
    cleaned === 'tata' ||
    cleaned === 'alvida' ||
    cleaned.includes('bye cikka');
  if (isFarewell) {
    return {
      intentId: 'smalltalk.farewell',
      category: 'smalltalk',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['farewell'],
    };
  }

  // 6. Identity / About Cikka
  const isIdentity =
    cleaned.includes('who are you') ||
    cleaned.includes('what is cikka') ||
    cleaned.includes('who made cikka') ||
    cleaned.includes('about cikka') ||
    cleaned.includes('cikka company') ||
    cleaned.includes('founder of cikka');
  if (isIdentity) {
    return {
      intentId: 'smalltalk.identity',
      category: 'smalltalk',
      confidence: 0.98,
      matchType: 'phrase',
      matchedKeywords: ['identity'],
    };
  }

  // 7. Ambassador Capabilities
  const isCapabilityQuery =
    cleaned === 'what u can do' ||
    cleaned === 'what can you do' ||
    cleaned.includes('what u can do') ||
    cleaned.includes('what can you do') ||
    cleaned.includes('what do you do') ||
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

  // 8. Frustration, anger, scam, fraud escalation (Highest Empathy)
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
    cleaned.includes('bsdk') ||
    cleaned.includes('bhosdike') ||
    cleaned.includes('stole my money') ||
    cleaned.includes('useless bot') ||
    cleaned.includes('very angry') ||
    cleaned.includes('cheat company') ||
    cleaned.includes('frustrated abusive') ||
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

  // 9. Personal Live User Snapshot Queries
  // (a) Active Orders & Tracking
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

  // (b) Pending Credit Card Bills & Dues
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

  // (c) Reward & Wallet Balance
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

  // (d) Shopping Cart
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

  // (e) Account Profile
  const isPersonalProfile =
    cleaned.includes('my profile') ||
    cleaned.includes('my account') ||
    cleaned.includes('my registered') ||
    cleaned.includes('my phone') ||
    cleaned.includes('my mobile') ||
    cleaned.includes('mera phone') ||
    cleaned.includes('mera number') ||
    cleaned.includes('my email');
  if (isPersonalProfile) {
    return {
      intentId: 'user.account_profile',
      category: 'account',
      confidence: 0.95,
      matchType: 'phrase',
      matchedKeywords: ['personal_profile'],
    };
  }

  // (f) Recommend Deals / Maximize Rewards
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

  // ── STAGE 2: HIGH-PRIORITY DOMAIN DISAMBIGUATION RULES ──

  // 1. Utility Bills (BBPS)
  if (cleaned.includes('electricity') || cleaned.includes('bijli') || cleaned.includes('light bill') || cleaned.includes('power bill')) {
    return { intentId: 'bbps.electricity', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['electricity_bill'] };
  }
  if (cleaned.includes('mobile recharge') || cleaned.includes('phone recharge') || (cleaned.includes('recharge') && (cleaned.includes('jio') || cleaned.includes('airtel') || cleaned.includes('vi') || cleaned.includes('prepaid')))) {
    return { intentId: 'bbps.mobile_recharge', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['mobile_recharge'] };
  }
  if (cleaned.includes('fastag') || cleaned.includes('toll recharge')) {
    return { intentId: 'bbps.fastag', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['fastag_recharge'] };
  }
  if (cleaned.includes('dth') || cleaned.includes('tata play') || cleaned.includes('dish tv') || cleaned.includes('tv recharge')) {
    return { intentId: 'bbps.dth', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['dth_recharge'] };
  }
  if (cleaned.includes('gas bill') || cleaned.includes('water bill') || cleaned.includes('broadband bill') || cleaned.includes('wifi bill') || cleaned.includes('piped gas')) {
    return { intentId: 'bbps.gas_water_broadband', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['utility_bills'] };
  }

  // 2. Card Management
  if (cleaned.includes('add card') || cleaned.includes('link card') || cleaned.includes('link credit card') || cleaned.includes('naya card')) {
    return { intentId: 'payments.card_linking', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['card_linking'] };
  }
  if (cleaned.includes('delete card') || cleaned.includes('remove card') || cleaned.includes('unlink card') || cleaned.includes('card hataye')) {
    return { intentId: 'payments.delete_card', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['delete_card'] };
  }
  if (cleaned.includes('already linked') || cleaned.includes('duplicate card')) {
    return { intentId: 'payments.duplicate_card_alert', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['duplicate_card'] };
  }
  if (cleaned.includes('convenience fee') || cleaned.includes('platform fee') || cleaned.includes('extra charge') || cleaned.includes('free payment') || cleaned.includes('zero fee')) {
    return { intentId: 'payments.zero_convenience_fee', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['zero_convenience_fee'] };
  }
  if (cleaned.includes('minimum due') || cleaned.includes('min due') || cleaned.includes('minimum amount due')) {
    return { intentId: 'payments.minimum_due_vs_total', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['minimum_due'] };
  }
  if (cleaned.includes('statement date') || cleaned.includes('billing cycle') || cleaned.includes('grace period')) {
    return { intentId: 'payments.statement_vs_due_date', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['statement_date'] };
  }
  if (cleaned.includes('utr') || cleaned.includes('receipt') || cleaned.includes('payment proof')) {
    return { intentId: 'payments.utr_receipt', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['utr_receipt'] };
  }
  if (cleaned.includes('cibil') || cleaned.includes('credit score') || cleaned.includes('experian')) {
    return { intentId: 'payments.credit_score', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['credit_score'] };
  }

  // 3. Payments: Failed vs Duplicate vs Settle
  const mentionsDeduction =
    cleaned.includes('deducted') ||
    cleaned.includes('debited') ||
    cleaned.includes('kat gaye') ||
    cleaned.includes('kat gaya') ||
    cleaned.includes('failed') ||
    cleaned.includes('fail') ||
    cleaned.includes('fas gaya');

  const mentionsTwice =
    cleaned.includes('twice') ||
    cleaned.includes('double') ||
    cleaned.includes('two times') ||
    cleaned.includes('do bar') ||
    cleaned.includes('2 bar');

  if (mentionsDeduction && mentionsTwice) {
    return { intentId: 'payments.duplicate_debit', category: 'payments', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['duplicate_debit'] };
  }

  if (mentionsDeduction && !mentionsTwice && (cleaned.includes('bill') || cleaned.includes('payment') || cleaned.includes('money') || cleaned.includes('order'))) {
    return { intentId: 'payments.failed_transaction', category: 'payments', confidence: 0.93, matchType: 'phrase', matchedKeywords: ['failed_transaction'] };
  }

  // 4. Rewards: Cashback Withdrawal vs Redeem Points vs Points Expiry
  if (cleaned.includes('expire') || cleaned.includes('expiry') || (cleaned.includes('validity') && cleaned.includes('point'))) {
    return { intentId: 'rewards.points_expiry', category: 'rewards', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['points_expiry'] };
  }

  if (
    (cleaned.includes('withdraw') || cleaned.includes('transfer to bank') || cleaned.includes('bank me')) &&
    (cleaned.includes('cashback') || cleaned.includes('wallet') || cleaned.includes('paisa') || cleaned.includes('money'))
  ) {
    return { intentId: 'rewards.cashback_withdrawal', category: 'rewards', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['cashback_withdrawal'] };
  }

  const mentionsEarnPoints =
    cleaned.includes('earn') ||
    cleaned.includes('kamaye') ||
    cleaned.includes('how to get point') ||
    cleaned.includes('earning point');

  const mentionsRedeem =
    cleaned.includes('redeem') ||
    cleaned.includes('use point') ||
    cleaned.includes('spend point') ||
    cleaned.includes('use points') ||
    cleaned.includes('points kaise use') ||
    cleaned.includes('apply point');

  if (mentionsRedeem && !mentionsEarnPoints) {
    return { intentId: 'rewards.redeem_points', category: 'rewards', confidence: 0.92, matchType: 'phrase', matchedKeywords: ['redeem_points'] };
  }
  if (mentionsEarnPoints && !mentionsRedeem) {
    return { intentId: 'rewards.earn_points', category: 'rewards', confidence: 0.92, matchType: 'phrase', matchedKeywords: ['earn_points'] };
  }

  // 5. Orders: Return vs Cancellation vs Damaged
  if (cleaned.includes('damaged') || cleaned.includes('broken') || cleaned.includes('defective') || cleaned.includes('kharab') || cleaned.includes('tuta') || cleaned.includes('wrong item') || cleaned.includes('wrong product')) {
    return { intentId: 'orders.damaged_item', category: 'orders', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['damaged_item'] };
  }
  if (cleaned.includes('cancel order') || (cleaned.includes('cancel') && cleaned.includes('order'))) {
    return { intentId: 'orders.cancellation', category: 'orders', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['cancel_order'] };
  }
  if (cleaned.includes('return') || cleaned.includes('wapas') || cleaned.includes('replacement') || cleaned.includes('exchange')) {
    return { intentId: 'orders.return_refund', category: 'orders', confidence: 0.94, matchType: 'phrase', matchedKeywords: ['return_refund'] };
  }

  // 6. Account & Security
  if (cleaned.includes('change phone') || cleaned.includes('change mobile') || cleaned.includes('phone number change') || cleaned.includes('number badalna')) {
    return { intentId: 'account.change_phone', category: 'account', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['change_phone'] };
  }
  if (cleaned.includes('change email') || cleaned.includes('update email') || cleaned.includes('email badalna')) {
    return { intentId: 'account.change_email', category: 'account', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['change_email'] };
  }
  if (cleaned.includes('kyc') || cleaned.includes('pan card') || cleaned.includes('pan verification')) {
    return { intentId: 'account.kyc_pan', category: 'account', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['kyc_pan'] };
  }
  if (cleaned.includes('app lock') || cleaned.includes('biometric') || cleaned.includes('fingerprint') || cleaned.includes('face id')) {
    return { intentId: 'account.biometric_lock', category: 'security', confidence: 0.95, matchType: 'phrase', matchedKeywords: ['biometric_lock'] };
  }
  if (cleaned.includes('otp')) {
    return { intentId: 'account.otp_issue', category: 'account', confidence: 0.92, matchType: 'phrase', matchedKeywords: ['otp_issue'] };
  }
  if (cleaned.includes('delete account') || cleaned.includes('deactivate account') || cleaned.includes('account band')) {
    return { intentId: 'account.delete_account', category: 'account', confidence: 0.92, matchType: 'phrase', matchedKeywords: ['delete_account'] };
  }

  // 7. Human Agent & Urgency
  if (cleaned.includes('urgent') || cleaned.includes('emergency') || cleaned.includes('jaldi solve')) {
    return { intentId: 'support.escalate_urgency', category: 'support', confidence: 0.96, matchType: 'phrase', matchedKeywords: ['urgent_escalation'] };
  }
  if (cleaned.includes('human agent') || cleaned.includes('support agent') || cleaned.includes('customer care') || cleaned.includes('agent se baat') || cleaned.includes('insan se baat') || cleaned.includes('call support') || cleaned.includes('raise ticket')) {
    return { intentId: 'support.human_agent', category: 'support', confidence: 0.96, matchType: 'phrase', matchedKeywords: ['human_agent'] };
  }

  // ── STAGE 3: EXACT & HIGH-CONFIDENCE PHRASE MATCH ──
  for (const def of CIKKA_INTENT_REGISTRY) {
    for (const phrase of def.phrases) {
      const normPhrase = phrase.toLowerCase().trim();
      if (
        cleaned === normPhrase ||
        translated === normPhrase ||
        (cleaned.length > 10 && normPhrase.includes(cleaned)) ||
        (normPhrase.length > 10 && cleaned.includes(normPhrase))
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
            score += 26;
            matchedKws.push(`${token}~${kw}`);
            break;
          }
        }
      }
    }

    // 2. Normal keywords match (weight: 10)
    for (const kw of def.normalKeywords) {
      const lowerKw = kw.toLowerCase();
      if (tokens.includes(lowerKw) || cleaned.includes(lowerKw)) {
        score += 10;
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
        score += overlap * 14;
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

  // Lower minimum threshold to 10 for broad coverage
  if (candidates.length === 0 || candidates[0].score < 10) {
    return {
      intentId: 'fallback.general',
      category: 'fallback',
      confidence: 0,
      matchType: 'fallback',
      matchedKeywords: tokens,
    };
  }

  const top = candidates[0];
  const confidence = Math.min(top.score / 60, 0.99);

  // Check for ambiguous tie (top 2 close candidates)
  if (candidates.length >= 2 && candidates[1].score >= 20) {
    const diff = top.score - candidates[1].score;
    if (diff <= 5 && top.category !== candidates[1].category) {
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
