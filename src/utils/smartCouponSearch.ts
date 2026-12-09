import type { BrandItem } from '../components/HubbleCouponsSection';

const STOP_WORDS = new Set(['and', '&', 'or', 'the', 'in', 'on', 'at', 'to', 'for', 'a', 'an', 'of', 'near', 'me']);

const SYNONYMS: Record<string, string[]> = {
  // Women / Girls / Ladies
  girl: ['fashion', 'beauty', 'jewellery', 'jewelry', 'nykaa', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'biba', 'aurelia', 'tattva', 'spa', 'cosmetic', 'skincare', 'makeup', 'perfume', 'hidesign', 'apparel', 'clothing', 'tanishq', 'kalyan', 'joyalukkas', 'caratlane', 'bluestone', 'giva', 'chumbak', 'women', 'ladies'],
  girls: ['fashion', 'beauty', 'jewellery', 'jewelry', 'nykaa', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'biba', 'aurelia', 'tattva', 'spa', 'cosmetic', 'skincare', 'makeup', 'perfume', 'hidesign', 'apparel', 'tanishq', 'kalyan', 'caratlane', 'giva', 'women', 'ladies'],
  woman: ['fashion', 'beauty', 'jewellery', 'jewelry', 'nykaa', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'biba', 'aurelia', 'tattva', 'spa', 'skincare', 'makeup', 'hidesign', 'tanishq', 'kalyan', 'caratlane', 'giva'],
  women: ['fashion', 'beauty', 'jewellery', 'jewelry', 'nykaa', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'biba', 'aurelia', 'tattva', 'spa', 'skincare', 'makeup', 'hidesign', 'tanishq', 'kalyan', 'caratlane', 'giva'],
  lady: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'ajio', 'westside', 'tattva', 'spa', 'hidesign'],
  ladies: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'ajio', 'westside', 'tattva', 'spa', 'hidesign'],
  female: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'ajio', 'westside', 'tattva', 'spa'],
  her: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'tattva', 'spa', 'giva', 'caratlane', 'tanishq', 'hidesign'],
  girlfriend: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'tattva', 'spa', 'giva', 'caratlane', 'starbucks', 'pvr'],
  gf: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'tattva', 'spa', 'giva', 'starbucks', 'pvr'],
  wife: ['fashion', 'beauty', 'jewellery', 'nykaa', 'myntra', 'tattva', 'spa', 'tanishq', 'kalyan', 'taj'],
  mom: ['fashion', 'beauty', 'jewellery', 'tanishq', 'kalyan', 'ikea', 'home', 'tattva', 'spa', 'bigbasket'],
  mother: ['fashion', 'beauty', 'jewellery', 'tanishq', 'kalyan', 'ikea', 'home', 'tattva', 'spa'],
  sister: ['fashion', 'beauty', 'nykaa', 'myntra', 'ajio', 'chumbak', 'giva', 'starbucks'],

  // Men / Boys / Him
  boy: ['fashion', 'watches', 'gaming', 'myntra', 'ajio', 'lifestyle', 'westside', 'pantaloons', 'peter england', 'allen solly', 'van heusen', 'louis philippe', 'raymond', 'fastrack', 'titan', 'helios', 'decathlon', 'puma', 'nike', 'adidas', 'playstation', 'xbox', 'steam', 'croma'],
  boys: ['fashion', 'watches', 'gaming', 'myntra', 'ajio', 'lifestyle', 'westside', 'pantaloons', 'peter england', 'allen solly', 'fastrack', 'titan', 'puma', 'nike', 'adidas', 'playstation', 'xbox', 'steam', 'croma'],
  men: ['fashion', 'watches', 'gaming', 'myntra', 'ajio', 'lifestyle', 'westside', 'pantaloons', 'peter england', 'allen solly', 'van heusen', 'louis philippe', 'raymond', 'fastrack', 'titan', 'helios', 'puma', 'adidas'],
  man: ['fashion', 'watches', 'gaming', 'myntra', 'ajio', 'lifestyle', 'titan', 'raymond', 'croma'],
  him: ['fashion', 'watches', 'gaming', 'myntra', 'titan', 'fastrack', 'croma', 'playstation'],
  boyfriend: ['fashion', 'watches', 'gaming', 'myntra', 'titan', 'fastrack', 'playstation', 'croma'],
  bf: ['fashion', 'watches', 'gaming', 'myntra', 'titan', 'playstation'],
  husband: ['fashion', 'watches', 'myntra', 'titan', 'raymond', 'allen solly', 'croma'],
  dad: ['watches', 'titan', 'raymond', 'croma', 'amazon', 'bigbasket', 'apollo'],
  father: ['watches', 'titan', 'raymond', 'croma', 'amazon', 'apollo'],

  // Kids & Toys
  kid: ['firstcry', 'hamleys', 'lego', 'amazon', 'flipkart', 'lifestyle', 'pantaloons', 'westside', 'max', 'gaming', 'baskin'],
  kids: ['firstcry', 'hamleys', 'lego', 'amazon', 'flipkart', 'lifestyle', 'pantaloons', 'westside', 'max', 'gaming', 'baskin'],
  child: ['firstcry', 'hamleys', 'amazon', 'flipkart', 'pantaloons', 'lifestyle'],
  children: ['firstcry', 'hamleys', 'amazon', 'flipkart', 'pantaloons', 'lifestyle'],
  baby: ['firstcry', 'amazon', 'flipkart', 'bigbasket', 'blinkit', 'zepto'],
  toy: ['hamleys', 'firstcry', 'amazon', 'flipkart', 'gaming'],

  // Ice Cream, Dairy, Bakery, Sweets & Chocolates (relates to quick-commerce & food delivery)
  havmor: ['blinkit', 'zepto', 'swiggy', 'instamart', 'bigbasket', 'jiomart', 'zomato', 'baskin', 'reliance', 'grocery'],
  amul: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'instamart', 'reliance', 'grocery'],
  kwality: ['blinkit', 'zepto', 'swiggy', 'instamart', 'bigbasket', 'zomato', 'baskin', 'grocery'],
  vadilal: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'instamart', 'grocery'],
  naturals: ['zomato', 'swiggy', 'blinkit', 'zepto', 'baskin', 'dining'],
  nic: ['zomato', 'swiggy', 'blinkit', 'zepto', 'baskin'],
  baskin: ['zomato', 'swiggy', 'blinkit', 'zepto', 'dining', 'food'],
  gianis: ['zomato', 'swiggy', 'blinkit', 'zepto'],
  motherdairy: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'reliance'],
  haldiram: ['blinkit', 'zepto', 'bigbasket', 'zomato', 'swiggy', 'jiomart'],
  bikano: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'zomato', 'swiggy'],
  cadbury: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'amazon'],
  chocolate: ['blinkit', 'zepto', 'bigbasket', 'swiggy', 'zomato', 'fnp', 'amazon'],
  icecream: ['blinkit', 'zepto', 'swiggy', 'instamart', 'bigbasket', 'zomato', 'baskin'],
  ice: ['blinkit', 'zepto', 'swiggy', 'instamart', 'bigbasket', 'zomato', 'baskin'],
  cream: ['blinkit', 'zepto', 'swiggy', 'instamart', 'bigbasket', 'zomato', 'baskin'],
  kulfi: ['blinkit', 'zepto', 'swiggy', 'zomato', 'baskin'],
  dairy: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'reliance'],
  milk: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'swiggy', 'reliance'],
  sweets: ['blinkit', 'zepto', 'bigbasket', 'zomato', 'swiggy', 'fnp'],
  mithai: ['blinkit', 'zepto', 'bigbasket', 'zomato', 'swiggy', 'fnp'],
  dessert: ['baskin', 'zomato', 'swiggy', 'blinkit', 'zepto', 'starbucks', 'dining'],
  cake: ['zomato', 'swiggy', 'baskin', 'fnp', 'blinkit', 'zepto', 'starbucks', 'dining'],
  bakery: ['zomato', 'swiggy', 'blinkit', 'zepto', 'starbucks'],

  // Food Delivery, QSR, Dining & Beverages
  dining: ['food', 'zomato', 'restaurant', 'cafe', 'swiggy', 'eatsure', 'dominos', 'marriott', 'taj', 'barbeque'],
  food: ['dining', 'zomato', 'swiggy', 'dominos', 'eatsure', 'pizza', 'burger', 'kfc', 'mcdonalds', 'blinkit', 'zepto'],
  restaurant: ['zomato', 'swiggy', 'eatsure', 'taj', 'marriott', 'barbeque', 'dining'],
  mcdonalds: ['zomato', 'swiggy', 'eatsure', 'dining', 'food'],
  kfc: ['zomato', 'swiggy', 'eatsure', 'dining', 'food'],
  burger: ['food', 'dining', 'mcdonalds', 'burger king', 'kfc', 'zomato', 'swiggy'],
  pizza: ['dominos', 'pizza hut', 'zomato', 'swiggy', 'food', 'dining'],
  dominos: ['zomato', 'swiggy', 'food', 'dining'],
  subway: ['zomato', 'swiggy', 'eatsure', 'dining'],
  biryani: ['zomato', 'swiggy', 'eatsure', 'behrouz', 'food', 'dining'],
  momos: ['zomato', 'swiggy', 'eatsure', 'blinkit', 'zepto'],
  snack: ['zepto', 'blinkit', 'instamart', 'zomato', 'swiggy', 'chaayos', 'bigbasket'],
  snacks: ['zepto', 'blinkit', 'instamart', 'zomato', 'swiggy', 'chaayos', 'bigbasket'],
  chips: ['zepto', 'blinkit', 'bigbasket', 'jiomart', 'swiggy'],
  coffee: ['starbucks', 'cafe', 'cafes', 'beverages', 'chaayos', 'costa', 'barista', 'third wave', 'blue tokai', 'zomato', 'swiggy'],
  cafe: ['coffee', 'starbucks', 'beverages', 'chaayos', 'costa', 'barista', 'third wave', 'blue tokai', 'tea', 'zomato'],
  tea: ['chaayos', 'starbucks', 'cafe', 'zepto', 'blinkit', 'bigbasket'],
  chai: ['chaayos', 'cafe', 'zomato', 'swiggy', 'zepto', 'blinkit'],

  // Groceries, Supermarkets & Pharmacy
  grocery: ['zepto', 'mart', 'smart', 'supermarket', 'blinkit', 'groceries', 'bigbasket', 'instamart', 'dmart', 'reliance', 'jiomart', 'swiggy'],
  groceries: ['grocery', 'zepto', 'mart', 'smart', 'bigbasket', 'blinkit', 'instamart', 'jiomart', 'reliance', 'swiggy'],
  supermarket: ['reliance', 'smart', 'mart', 'bigbasket', 'dmart', 'zepto', 'blinkit', 'jiomart'],
  dmart: ['jiomart', 'reliance', 'bigbasket', 'blinkit', 'zepto', 'grocery'],
  spencers: ['bigbasket', 'jiomart', 'reliance', 'blinkit', 'zepto', 'grocery'],
  kirana: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'reliance'],
  vegetables: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'reliance', 'swiggy'],
  fruits: ['blinkit', 'zepto', 'bigbasket', 'jiomart', 'reliance', 'swiggy'],
  medicine: ['apollo', 'pharmeasy', '1mg', 'netmeds', 'blinkit', 'zepto', 'amazon'],
  pharmacy: ['apollo', 'pharmeasy', '1mg', 'netmeds', 'blinkit', 'zepto'],
  pharmeasy: ['apollo', '1mg', 'netmeds', 'blinkit', 'zepto'],

  // Fashion, Footwear, Watches, Jewellery & Beauty
  fashion: ['apparel', 'clothes', 'clothing', 'myntra', 'ajio', 'pantaloons', 'lifestyle', 'westside', 'nykaa', 'footwear', 'shoes', 'biba', 'zara'],
  zara: ['myntra', 'ajio', 'westside', 'tata cliq', 'lifestyle', 'shoppers stop', 'fashion'],
  hm: ['myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'fashion'],
  uniqlo: ['myntra', 'ajio', 'westside', 'lifestyle', 'fashion'],
  zudio: ['westside', 'pantaloons', 'ajio', 'myntra', 'max', 'fashion'],
  clothes: ['fashion', 'apparel', 'clothing', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle'],
  dress: ['fashion', 'apparel', 'myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'biba', 'aurelia', 'nykaa'],
  jeans: ['myntra', 'ajio', 'westside', 'pantaloons', 'lifestyle', 'levis', 'amazon', 'flipkart'],
  levis: ['myntra', 'ajio', 'amazon', 'flipkart', 'lifestyle', 'shoppers stop'],
  shopping: ['amazon', 'flipkart', 'myntra', 'ajio', 'tata cliq', 'nykaa', 'reliance', 'lifestyle', 'westside'],
  mall: ['amazon', 'flipkart', 'myntra', 'lifestyle', 'westside', 'pantaloons', 'shoppers stop', 'tata cliq'],
  shoe: ['bata', 'metro', 'mochi', 'puma', 'nike', 'adidas', 'skechers', 'woodland', 'crocs', 'myntra', 'ajio', 'footwear'],
  shoes: ['bata', 'metro', 'mochi', 'puma', 'nike', 'adidas', 'skechers', 'woodland', 'crocs', 'myntra', 'ajio', 'footwear'],
  sneaker: ['puma', 'nike', 'adidas', 'skechers', 'myntra', 'ajio', 'footwear', 'flipkart'],
  nike: ['myntra', 'ajio', 'puma', 'adidas', 'flipkart', 'amazon', 'decathlon', 'footwear'],
  adidas: ['myntra', 'ajio', 'puma', 'nike', 'flipkart', 'amazon', 'decathlon', 'footwear'],
  footwear: ['bata', 'metro', 'mochi', 'puma', 'nike', 'adidas', 'skechers', 'myntra', 'ajio', 'fashion'],
  bag: ['travel', 'luggage', 'bags', 'fashion', 'amazon', 'flipkart', 'myntra', 'hidesign', 'wildcraft', 'american tourister'],
  handbag: ['hidesign', 'myntra', 'ajio', 'nykaa', 'lifestyle', 'westside', 'fashion'],
  luggage: ['travel', 'makemytrip', 'amazon', 'flipkart', 'safari', 'vip', 'american tourister'],
  suitcase: ['travel', 'makemytrip', 'amazon', 'flipkart', 'safari', 'vip', 'american tourister'],
  jewellery: ['jewelry', 'gold', 'diamond', 'kalyan', 'joyalukkas', 'tanishq', 'caratlane', 'bluestone', 'giva'],
  jewelry: ['jewellery', 'gold', 'diamond', 'kalyan', 'joyalukkas', 'tanishq', 'caratlane', 'bluestone', 'giva'],
  gold: ['jewellery', 'jewelry', 'kalyan', 'joyalukkas', 'indriya', 'tanishq', 'caratlane'],
  watch: ['watches', 'titan', 'fastrack', 'helios', 'casio', 'timex', 'citizen', 'fossil', 'sonata', 'tissot'],
  watches: ['watch', 'titan', 'fastrack', 'helios', 'casio', 'timex', 'citizen', 'fossil', 'sonata', 'tissot'],
  beauty: ['spa', 'wellness', 'tattva', 'nykaa', 'sephora', 'sugar', 'mamaearth', 'plum', 'tira'],
  makeup: ['nykaa', 'sephora', 'sugar', 'tira', 'beauty', 'myntra', 'cosmetic'],
  skincare: ['nykaa', 'mamaearth', 'plum', 'biotique', 'beauty', 'tattva', 'sephora'],
  cosmetic: ['nykaa', 'sephora', 'sugar', 'tira', 'beauty', 'myntra'],
  perfume: ['nykaa', 'sephora', 'lifestyle', 'shoppers stop', 'myntra', 'beauty'],
  spa: ['beauty', 'wellness', 'tattva', 'taj'],
  wellness: ['tattva', 'spa', 'apollo', 'pharmeasy', 'healthifyme', '1mg'],

  // Entertainment, Movies, OTT & Gaming
  movies: ['cinema', 'pvr', 'inox', 'bookmyshow', 'entertainment', 'theatre', 'movie'],
  movie: ['cinema', 'pvr', 'inox', 'bookmyshow', 'entertainment', 'theatre', 'movies'],
  cinema: ['movies', 'pvr', 'inox', 'bookmyshow', 'entertainment'],
  netflix: ['amazon', 'flipkart', 'google play', 'sonyliv', 'zee5', 'bookmyshow', 'entertainment'],
  hotstar: ['sonyliv', 'zee5', 'fancode', 'jio', 'google play', 'entertainment'],
  ott: ['sony', 'sonyliv', 'zee5', 'hotstar', 'jio', 'fancode', 'entertainment'],
  stream: ['sony', 'sonyliv', 'zee5', 'hotstar', 'fancode', 'entertainment'],
  cricket: ['fancode', 'hotstar', 'sonyliv', 'zee5', 'entertainment', 'sports'],
  sports: ['decathlon', 'puma', 'nike', 'adidas', 'fancode', 'cult'],
  gaming: ['playstation', 'xbox', 'steam', 'games', 'unipin', 'google play'],
  ps5: ['playstation', 'sony', 'amazon', 'flipkart', 'croma', 'gaming'],
  valorant: ['unipin', 'playstation', 'steam', 'google play', 'gaming'],
  bgmi: ['unipin', 'google play', 'gaming', 'amazon'],
  pubg: ['unipin', 'google play', 'gaming'],
  console: ['gaming', 'playstation', 'xbox', 'steam'],
  controller: ['gaming', 'playstation', 'xbox', 'steam'],

  // Travel, Airlines, Hotels & Cabs
  travel: ['flights', 'flight', 'hotel', 'makemytrip', 'uber', 'ola', 'stays', 'yatra', 'cleartrip', 'easemytrip'],
  indigo: ['makemytrip', 'cleartrip', 'easemytrip', 'yatra', 'ixigo', 'travel', 'flight'],
  airindia: ['makemytrip', 'cleartrip', 'easemytrip', 'yatra', 'travel', 'flight'],
  airplane: ['travel', 'flight', 'flights', 'makemytrip', 'easemytrip', 'cleartrip', 'yatra'],
  flight: ['travel', 'makemytrip', 'flights', 'cleartrip', 'easemytrip', 'yatra'],
  flights: ['travel', 'makemytrip', 'flight', 'cleartrip', 'easemytrip', 'yatra'],
  cab: ['uber', 'ola', 'rapido', 'travel'],
  taxi: ['uber', 'ola', 'rapido', 'travel'],
  ride: ['uber', 'ola', 'rapido', 'travel'],
  rapido: ['uber', 'ola', 'travel'],
  oyo: ['makemytrip', 'taj', 'marriott', 'cleartrip', 'yatra', 'hotels', 'travel'],
  airbnb: ['makemytrip', 'taj', 'marriott', 'cleartrip', 'yatra', 'hotels'],
  hotel: ['hotels', 'taj', 'marriott', 'itc', 'travel', 'stays', 'makemytrip'],
  hotels: ['hotel', 'taj', 'marriott', 'itc', 'travel', 'stays', 'makemytrip'],
  stays: ['hotels', 'hotel', 'taj', 'marriott', 'travel'],

  // Tech, Mobiles & Electronics
  tech: ['electronics', 'reliance digital', 'croma', 'vijay sales', 'gadgets', 'amazon', 'flipkart'],
  electronics: ['tech', 'reliance digital', 'croma', 'vijay sales', 'gadgets', 'amazon', 'flipkart', 'tata cliq'],
  iphone: ['apple', 'croma', 'reliance digital', 'vijay sales', 'amazon', 'flipkart', 'electronics'],
  samsung: ['croma', 'reliance digital', 'vijay sales', 'amazon', 'flipkart', 'electronics'],
  oneplus: ['amazon', 'flipkart', 'croma', 'reliance digital', 'vijay sales', 'electronics'],
  boat: ['amazon', 'flipkart', 'croma', 'reliance digital', 'myntra', 'electronics'],
  phone: ['croma', 'reliance digital', 'vijay sales', 'amazon', 'flipkart', 'electronics'],
  mobile: ['croma', 'reliance digital', 'vijay sales', 'amazon', 'flipkart', 'electronics'],
  laptop: ['croma', 'reliance digital', 'vijay sales', 'amazon', 'flipkart', 'electronics'],
  gadget: ['croma', 'reliance digital', 'amazon', 'flipkart', 'electronics'],

  // Home & Gifts
  home: ['ikea', 'furnishing', 'decor', 'chumbak', 'home centre', 'pepperfry', 'urban ladder', 'amazon', 'flipkart'],
  decor: ['home', 'ikea', 'furnishing', 'chumbak', 'home centre', 'amazon'],
  furniture: ['ikea', 'home centre', 'pepperfry', 'urban ladder', 'home', 'amazon', 'flipkart'],
  gift: ['amazon', 'flipkart', 'myntra', 'nykaa', 'titan', 'kalyan', 'tanishq', 'taj', 'pvr', 'starbucks', 'fnp', 'igp'],
  gifts: ['amazon', 'flipkart', 'myntra', 'nykaa', 'titan', 'kalyan', 'tanishq', 'taj', 'pvr', 'starbucks', 'fnp', 'igp'],
  birthday: ['zomato', 'swiggy', 'baskin', 'starbucks', 'pvr', 'myntra', 'nykaa', 'amazon', 'fnp', 'taj', 'blinkit', 'zepto'],
  anniversary: ['taj', 'marriott', 'itc', 'tanishq', 'kalyan', 'tattva', 'myntra', 'nykaa'],
  wedding: ['tanishq', 'kalyan', 'joyalukkas', 'taj', 'manyavar', 'raymond', 'myntra'],
};

// Popular universal fallback keywords when an obscure/new brand name has no direct match or dictionary entry
const UNIVERSAL_RELATABLE_KEYWORDS = [
  'blinkit',
  'zepto',
  'swiggy',
  'zomato',
  'amazon',
  'flipkart',
  'bigbasket',
  'jiomart',
  'myntra',
  'nykaa',
];

function stemToken(t: string): string[] {
  const variants = [t];
  if (t.length > 4 && t.endsWith('es')) variants.push(t.slice(0, -2));
  if (t.length > 3 && t.endsWith('s')) variants.push(t.slice(0, -1));
  if (t.length > 4 && t.endsWith('ing')) variants.push(t.slice(0, -3));
  return variants;
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

export interface SmartSearchResult {
  results: BrandItem[];
  isRelatedFallback: boolean;
}

export function smartSearchCoupons(pool: BrandItem[], rawQuery: string): SmartSearchResult {
  const rawQ = rawQuery.trim().toLowerCase();
  if (!rawQ) {
    return { results: pool, isRelatedFallback: false };
  }

  const rawTokens = rawQ
    .split(/[\s,&/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  const tokens: string[] = [];
  for (const rt of rawTokens) {
    for (const v of stemToken(rt)) {
      if (!tokens.includes(v)) tokens.push(v);
    }
  }

  const synonymKeys = Object.keys(SYNONYMS);
  const expandedTokens = new Set<string>();

  for (const t of tokens) {
    if (SYNONYMS[t]) {
      for (const s of SYNONYMS[t]) expandedTokens.add(s);
    }
    if (t.length >= 3) {
      for (const key of synonymKeys) {
        if (key.startsWith(t) || (t.length >= 4 && editDistance(t, key) <= (t.length >= 7 ? 2 : 1))) {
          expandedTokens.add(key);
          for (const s of SYNONYMS[key]) expandedTokens.add(s);
        }
      }
    }
  }

  const isWatchOnlyQuery =
    /\bwatch(es)?\b/.test(rawQ) && !/\b(jewel|jewellery|jewelry|gold|diamond)\b/.test(rawQ);

  const directMatches: { brand: BrandItem; score: number }[] = [];
  const relatedMatches: { brand: BrandItem; score: number }[] = [];

  for (const b of pool) {
    const title = (b.title || '').toLowerCase();
    const desc = (b.brandDescription || '').toLowerCase();
    const cat = (b.category || '').toLowerCase().replace(/_/g, ' ');
    const subCat = (b.subCategory || '').toLowerCase().replace(/_/g, ' ');
    const cats = Array.isArray(b.categories)
      ? b.categories.join(' ').toLowerCase().replace(/_/g, ' ')
      : '';
    const tags = Array.isArray(b.tags) ? b.tags.join(' ').toLowerCase() : '';
    const fullText = `${title} ${desc} ${cat} ${subCat} ${cats} ${tags}`;

    if (isWatchOnlyQuery) {
      const isJewelleryBrand =
        /\b(jewel|jewels|jeweller|jewellers|jewellery|jewelry|gold|diamond)\b/.test(title) ||
        /\b(jewellery|jewelry)\b/.test(subCat);
      const hasExplicitWatchTitleOrTag =
        /\bwatch(es)?\b/.test(title) || /\bwatch(es)?\b/.test(tags);
      if (isJewelleryBrand && !hasExplicitWatchTitleOrTag) {
        continue;
      }
    }

    // 1. Direct exact / substring / token / typo match
    let directScore = 0;
    if (title === rawQ) directScore = 1000;
    else if (title.startsWith(rawQ)) directScore = 800;
    else if (title.includes(rawQ)) directScore = 600;
    else if (fullText.includes(rawQ)) directScore = 400;
    else {
      const titleWords = title.split(/[\s\-_&/]+/).filter(Boolean);
      for (const t of tokens) {
        if (title.includes(t)) {
          directScore = Math.max(directScore, 350);
        } else if (fullText.includes(t)) {
          directScore = Math.max(directScore, 220);
        } else if (t.length >= 4) {
          const maxDist = t.length >= 7 ? 2 : 1;
          for (const tw of titleWords) {
            if (editDistance(t, tw) <= maxDist) {
              directScore = Math.max(directScore, 300);
              break;
            }
          }
        }
      }
    }

    if (directScore > 0) {
      directMatches.push({ brand: b, score: directScore });
      continue;
    }

    // 2. Semantic / relatable brand match
    let relatedScore = 0;
    for (const token of expandedTokens) {
      if (title === token || title.startsWith(token)) {
        relatedScore += 90;
      } else if (title.includes(token)) {
        relatedScore += 65;
      } else if (cat.includes(token) || subCat.includes(token) || cats.includes(token) || tags.includes(token)) {
        relatedScore += 30;
      } else if (desc.includes(token)) {
        relatedScore += 15;
      }
    }

    if (relatedScore > 0) {
      relatedMatches.push({ brand: b, score: relatedScore });
    }
  }

  if (directMatches.length > 0) {
    directMatches.sort((a, b) => b.score - a.score || a.brand.title.localeCompare(b.brand.title));
    return {
      results: directMatches.map((m) => m.brand),
      isRelatedFallback: false,
    };
  }

  if (relatedMatches.length > 0) {
    relatedMatches.sort((a, b) => b.score - a.score || a.brand.title.localeCompare(b.brand.title));
    return {
      results: relatedMatches.map((m) => m.brand),
      isRelatedFallback: true,
    };
  }

  // 3. Universal relatable fallback for any unknown brand/keyword
  const fallbackScored: { brand: BrandItem; score: number }[] = [];
  for (const b of pool) {
    const title = (b.title || '').toLowerCase();
    const idx = UNIVERSAL_RELATABLE_KEYWORDS.findIndex((kw) => title.includes(kw));
    if (idx !== -1) {
      fallbackScored.push({ brand: b, score: 100 - idx });
    }
  }
  if (fallbackScored.length > 0) {
    fallbackScored.sort((a, b) => b.score - a.score);
    return {
      results: fallbackScored.map((m) => m.brand),
      isRelatedFallback: true,
    };
  }

  return {
    results: pool.slice(0, 10),
    isRelatedFallback: pool.length > 0,
  };
}
