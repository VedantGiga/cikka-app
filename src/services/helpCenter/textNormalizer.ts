/**
 * Cikka Help Center - Text Normalization, Slang & Hinglish Engine
 * 
 * Cleans user queries, compresses repeated chars, expands contractions (with word boundaries),
 * maps Hinglish idioms, handles internet slang & common typos,
 * removes noise words, and provides Levenshtein typo tolerance.
 */

// Common English Contractions with apostrophes
const APOSTROPHE_CONTRACTIONS: Record<string, string> = {
  "what's": 'what is',
  "where's": 'where is',
  "how's": 'how is',
  "can't": 'cannot',
  "won't": 'will not',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "i'm": 'i am',
  "i've": 'i have',
  "i'll": 'i will',
  "it's": 'it is',
  "let's": 'let us',
};

// Word boundary abbreviations (must NOT replace letters inside words like "return" or "expire")
const WORD_ABBREVIATIONS: [RegExp, string][] = [
  [/\bu\b/gi, 'you'],
  [/\bur\b/gi, 'your'],
  [/\br\b/gi, 'are'],
  [/\bplz\b|\bpls\b/gi, 'please'],
  [/\bthx\b|\bty\b|\bthanx\b|\bthnx\b/gi, 'thank you'],
];

// Common Hinglish / Slang / Colloquial Maps
const HINGLISH_PHRASE_MAP: [RegExp, string][] = [
  // Greetings & Casual Slang
  [/^(?:waasuo|waasup|wassup|wazup|wazzup|wassa|wasup|whatsup|watsup)\??$/gi, 'hello wassup'],
  [/\b(?:waasuo|waasup|wassup|wazup|wazzup|wassa|wasup|whatsup|watsup)\b/gi, 'wassup'],
  [/\b(?:kaisa\s+hai|kaise\s+ho|kese\s+ho|kya\s+haal|kya\s+hal|kya\s+chal\s+raha|aur\s+batao|sab\s+badhiya)\b/gi, 'how are you'],
  [/\b(?:namaste|namaskar|pranam|adab|sat\s+sri\s+akal)\b/gi, 'hello greeting'],
  [/\b(?:bhai|bro|dude|buddy|yaar|mitr|dost)\b/gi, 'friend'],

  // Gratitude & Appreciation
  [/\b(?:dhanyawad|dhanyavad|shukriya|bahut\s+badhiya|shandar|mast\s+app|great\s+app|super\s+app)\b/gi, 'thank you great'],

  // Frustration & Anger & Abuse Escalation
  [/\b(?:bsdk|bhosdike|bhosadike|mc|bc|madarchod|chutiya|harami|kamina|gandu|lodu|chutiye)\b/gi, 'frustrated abusive complaint'],
  [/\b(?:chor|chori|loot|loot\s+liya|fraud|scam|cheater|cheat\s+company|bakwas|ghatiya|worst\s+app|worst\s+service)\b/gi, 'frustrated fraud scam complaint'],
  [/\b(?:paisa\s+fas\s+gaya|paise\s+fas\s+gaye|money\s+stuck|amount\s+stuck)\b/gi, 'payment deducted failed stuck'],

  // Utility Bills (BBPS) - must run before generic "bill kaise bhare"
  [/bijli\s+ka\s+bill/gi, 'electricity bill payment bbps'],
  [/light\s+ka\s+bill/gi, 'electricity bill payment bbps'],
  [/current\s+bill/gi, 'electricity bill payment bbps'],
  [/mobile\s+recharge/gi, 'mobile prepaid recharge bill payment'],
  [/recharge\s+kaise\s+kare(?:n)?/gi, 'mobile recharge bill payment'],
  [/dth\s+recharge/gi, 'dth recharge tata play'],
  [/fastag\s+recharge/gi, 'fastag toll recharge'],

  // Payments / Deduction
  [/paise?\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'payment deducted failed'],
  [/rupaye?\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'money deducted failed'],
  [/amount\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'amount deducted failed'],
  [/debit\s+ho\s+g(?:aya?|ye?)/gi, 'money debited failed'],
  [/paisa\s+kat\s+gaya/gi, 'payment deducted'],
  [/paisa\s+wapas/gi, 'refund money back'],
  [/paise\s+wapas/gi, 'refund money back'],
  [/bill\s+kaise\s+bhare(?:n)?/gi, 'how to pay credit card bill'],
  [/bill\s+bharna\s+hai/gi, 'how to pay credit card bill'],
  [/card\s+kaise\s+jode(?:n)?/gi, 'how to link credit card'],
  [/naya\s+card\s+add/gi, 'how to link credit card'],
  [/card\s+delete\s+kaise/gi, 'how to delete credit card'],
  [/card\s+kaise\s+hataye(?:n)?/gi, 'how to delete credit card'],

  // Delivery / Tracking
  [/kaha\s+hai\s+mera\s+parcel/gi, 'where is my order tracking'],
  [/order\s+kaha\s+hai/gi, 'where is my order tracking'],
  [/kidhar\s+hai/gi, 'where is location tracking'],
  [/abhi\s+tak\s+nahi\s+aaya/gi, 'not delivered order tracking delay'],
  [/kab\s+tak\s+aayega/gi, 'when will it deliver tracking'],
  [/parcel\s+nahi\s+mila/gi, 'order not delivered tracking'],

  // Refund / Cancellation
  [/refund\s+kab\s+(?:milega|aayega)/gi, 'when will i get refund timeline'],
  [/cancel\s+karna\s+hai/gi, 'how to cancel order'],
  [/order\s+cancel\s+kaise/gi, 'how to cancel order'],
  [/wapas\s+kaise\s+kare/gi, 'how to return item refund'],
  [/kharab\s+product\s+aaya/gi, 'damaged defective product received'],
  [/tuta\s+hua\s+hai/gi, 'damaged broken item received'],

  // Rewards & Wallet
  [/points\s+kaise\s+use\s+kare/gi, 'how do i redeem my ci points'],
  [/points\s+kaise\s+milega/gi, 'how to earn ci points'],
  [/cashback\s+kaise\s+nikale/gi, 'how to withdraw wallet cashback'],
  [/bank\s+me\s+kaise\s+transfer\s+kare/gi, 'how to withdraw wallet cashback to upi'],
  [/cashback\s+kab\s+aayega/gi, 'when are cashback and ci points credited'],

  // Account / KYC / Security
  [/phone\s+number\s+change/gi, 'how to change registered mobile number'],
  [/mobile\s+number\s+badalna/gi, 'how to change registered mobile number'],
  [/email\s+change\s+karna/gi, 'how to change email address'],
  [/kyc\s+kaise\s+kare/gi, 'kyc pan card verification'],
  [/pan\s+card\s+kyu/gi, 'kyc pan card verification'],
  [/app\s+lock\s+kaise/gi, 'how does biometric app lock work'],
  [/fingerprint\s+kaise\s+lagaye/gi, 'how does biometric app lock work'],
  [/account\s+delete\s+kaise/gi, 'how to delete cikka account'],

  // Support / Human Contact
  [/agent\s+se\s+baat\s+karni\s+hai/gi, 'speak with human support agent'],
  [/insan\s+se\s+baat/gi, 'talk to human support specialist'],
  [/call\s+karo/gi, 'call customer support human agent'],
  [/customer\s+care\s+se\s+baat/gi, 'contact customer support human agent'],
  [/madad\s+chahiye/gi, 'need help support'],

  // How-to general
  [/kaise\s+kare(?:in)?/gi, 'how to do'],
  [/kaise\s+hoga/gi, 'how will it work'],
  [/kaise\s+use\s+kare/gi, 'how to use redeem'],
];

// Common Stopwords (for token filtering without losing interrogatives)
export const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'about',
  'into',
  'through',
  'during',
  'before',
  'after',
  'above',
  'below',
  'from',
  'up',
  'down',
  'and',
  'or',
  'but',
  'if',
  'my',
  'me',
  'i',
  'it',
  'its',
  'this',
  'that',
]);

/**
 * Compresses duplicate consecutive characters (e.g., 'heeeey' -> 'hey', 'waasup' -> 'wasup')
 */
export function compressRepeats(str: string): string {
  return str.replace(/(.)\1{2,}/g, '$1$1');
}

/**
 * Normalizes input text: expands contractions, applies Hinglish idioms,
 * removes punctuation, and returns clean tokens.
 */
export function normalizeQuery(query: string): {
  raw: string;
  cleaned: string;
  translated: string;
  tokens: string[];
} {
  if (!query) {
    return { raw: '', cleaned: '', translated: '', tokens: [] };
  }

  const raw = query.trim();
  let lowered = compressRepeats(raw.toLowerCase());

  // 1. Expand apostrophe contractions
  for (const [contraction, expansion] of Object.entries(APOSTROPHE_CONTRACTIONS)) {
    lowered = lowered.split(contraction).join(expansion);
  }

  // 2. Expand word-boundary abbreviations (u -> you, ur -> your, etc.)
  for (const [regex, replacement] of WORD_ABBREVIATIONS) {
    lowered = lowered.replace(regex, replacement);
  }

  // 3. Map Hinglish idioms & slang
  let translated = lowered;
  for (const [regex, replacement] of HINGLISH_PHRASE_MAP) {
    translated = translated.replace(regex, replacement);
  }

  // 4. Remove punctuation except alphanumeric and spaces
  const cleaned = translated
    .replace(/[?!.,;:'"()#\-_/\\|`~*&^%$@+=[\]{}<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 5. Tokenize
  const tokens = cleaned.split(' ').filter((t) => t.length > 0);

  return { raw, cleaned, translated, tokens };
}

/**
 * Computes Levenshtein Distance between two strings.
 * Used for typo tolerance on words >= 4 characters.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [i];
  }
  for (let j = 0; j <= b.length; j++) {
    d[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1, // deletion
        d[i][j - 1] + 1, // insertion
        d[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return d[a.length][b.length];
}

/**
 * Checks if a candidate token matches a target word within typo tolerance threshold.
 */
export function isFuzzyMatch(candidate: string, target: string): boolean {
  if (candidate === target) return true;
  if (candidate.length < 3 || target.length < 3) return false;

  // Exact starts-with or ends-with for common typos
  if (candidate.length >= 4 && target.length >= 4) {
    if (candidate.startsWith(target) || target.startsWith(candidate)) return true;
  }

  const maxDist = target.length <= 4 ? 1 : target.length <= 7 ? 2 : 3;
  return levenshteinDistance(candidate, target) <= maxDist;
}
