/**
 * Cikka Help Center - Text Normalization & Hinglish Engine
 * 
 * Cleans user queries, expands contractions, maps Hinglish idioms,
 * removes noise words, and provides Levenshtein typo tolerance.
 */

// Common English Contractions
const CONTRACTIONS: Record<string, string> = {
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

// Common Hinglish / Colloquial Hindi-English Maps
const HINGLISH_PHRASE_MAP: [RegExp, string][] = [
  // Payments / Deduction
  [/paise?\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'payment deducted failed'],
  [/rupaye?\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'money deducted failed'],
  [/amount\s+k(?:a|u)t\s+g(?:aye?|ya)/gi, 'amount deducted failed'],
  [/debit\s+ho\s+g(?:aya?|ye?)/gi, 'money debited failed'],
  [/paisa\s+kat\s+gaya/gi, 'payment deducted'],
  [/paisa\s+wapas/gi, 'refund money back'],
  [/paise\s+wapas/gi, 'refund money back'],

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

  // Support / Human Contact
  [/agent\s+se\s+baat\s+karni\s+hai/gi, 'speak with human support agent'],
  [/insan\s+se\s+baat/gi, 'talk to human support specialist'],
  [/call\s+karo/gi, 'call customer support human agent'],
  [/customer\s+care\s+se\s+baat/gi, 'contact customer support human agent'],
  [/madad\s+chahiye/gi, 'need help support'],

  // How-to
  [/kaise\s+kare(?:in)?/gi, 'how to do'],
  [/kaise\s+hoga/gi, 'how will it work'],
  [/kaise\s+use\s+kare/gi, 'how to use redeem'],
  [/points\s+kaise\s+use\s+kare/gi, 'how do i redeem my ci points'],
  [/app\s+lock\s+kaise/gi, 'how does biometric app lock work'],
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
  'you',
  'your',
  'it',
  'its',
  'this',
  'that',
]);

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
  let lowered = raw.toLowerCase();

  // 1. Expand contractions
  for (const [contraction, expansion] of Object.entries(CONTRACTIONS)) {
    lowered = lowered.split(contraction).join(expansion);
  }

  // 2. Map Hinglish idioms
  let translated = lowered;
  for (const [regex, replacement] of HINGLISH_PHRASE_MAP) {
    translated = translated.replace(regex, replacement);
  }

  // 3. Remove punctuation except alphanumeric and spaces
  const cleaned = translated
    .replace(/[?!.,;:'"()#\-_/\\|`~*&^%$@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 4. Tokenize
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
  if (candidate.length < 4 || target.length < 4) return false;

  const maxDist = target.length <= 5 ? 1 : 2;
  return levenshteinDistance(candidate, target) <= maxDist;
}
