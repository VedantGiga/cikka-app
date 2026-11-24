/**
 * Cikka Help Center - Authoritative Knowledge Base
 * 
 * Source of truth for local chatbot answers, verified timelines,
 * multi-phrase response variations, contextual follow-ups, and action hooks.
 * 
 * Strict Platform Invariants:
 * 1. Never disclose CI Points conversion rates (strictly restricted).
 * 2. Never ask for or expose OTP, UPI PIN, ATM PIN, or card CVV.
 * 3. Never claim real-time database modifications without live backend.
 */

import { KnowledgeItem } from './types';

export const CIKKA_KNOWLEDGE_BASE: Record<string, KnowledgeItem> = {
  // ── PAYMENTS & BILL PAY ──
  'payments.bill_settlement': {
    id: 'kb_bill_settlement',
    intentId: 'payments.bill_settlement',
    category: 'payments',
    title: 'BBPS Credit Card Bill Settlement Timeline',
    shortTitle: 'Bill Settlement Timeline',
    responses: [
      'Credit card bill payments routed via the official Bharat BillPay (BBPS) network typically settle within 15 to 30 minutes with your issuing bank.\n\n• An official NPCI / BBPS reference number (UTR) is generated instantly in your Payment History.\n• If a bank experiences peak gateway delays, settlement is guaranteed within 2 business hours.',
      'Your credit card bill payment through Bharat BillPay (BBPS) normally settles in 15–30 minutes.\n\n• You will receive an official NPCI / BBPS UTR number right after payment.\n• In rare bank server delays, issuing banks take up to 2 business hours to reflect clearance.',
    ],
    contextualFollowUps: {
      'how long': 'BBPS payments settle in 15 to 30 minutes, with a maximum SLA guarantee of 2 business hours.',
      'why delay': 'Bank server synchronization during peak hours can occasionally delay receipt. As long as your UTR number is generated, your payment is secure.',
      'where is utr': 'You can view the NPCI reference (UTR) by opening Profile > Payment History and tapping on the transaction.',
    },
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'What if my payment is deducted but bill shows pending?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'View Payment History →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.failed_transaction': {
    id: 'kb_payment_failed',
    intentId: 'payments.failed_transaction',
    category: 'payments',
    title: 'Payment Deducted but Transaction Failed',
    shortTitle: 'Failed Transaction Settlement',
    responses: [
      'If money was deducted from your account but the payment failed to settle, your funds are completely safe under RBI auto-reversal guidelines:\n\n• Inter-bank reconciliation initiates within 24 hours.\n• Auto-reversal to your original payment source (UPI/Bank) completes in 3 to 5 business days.\n• Keep your UPI reference number (UTR) handy for reference.',
      'Don’t worry! If money was debited but the transaction didn’t complete, RBI mandates automatic reversals:\n\n• Funds are held securely in the banking gateway clearing escrow.\n• The amount will be refunded directly to your original bank account within 3–5 working days.',
    ],
    contextualFollowUps: {
      'how long': 'Banking reversals take 3 to 5 business days to credit back to your bank account.',
      'my money': 'Your money is safe in the banking clearing gateway and will reverse back automatically.',
      'what to do': 'Check your bank statement in 3–5 business days. If not received, raise a ticket with your UTR in Help & Support.',
    },
    suggestedQuestions: [
      'What if money was deducted twice?',
      'How long does a credit card bill payment take to settle?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'Check Transaction Status →',
    },
    metadata: { verified: true, module: 'Payments' },
  },

  'payments.duplicate_debit': {
    id: 'kb_duplicate_debit',
    intentId: 'payments.duplicate_debit',
    category: 'payments',
    title: 'Amount Deducted Twice for One Payment',
    shortTitle: 'Duplicate Payment Reversal',
    responses: [
      'If your account was debited twice for a single transaction, the banking network flags the duplicate entry automatically:\n\n• Only one payment is applied toward your card dues or order.\n• The duplicate charge is automatically reversed by your bank within 3 to 5 business days.\n• No manual dispute is required if the second attempt failed on the screen.',
    ],
    suggestedQuestions: [
      'What if my payment is deducted but bill shows pending?',
      'How long does a credit card bill payment take to settle?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'View Payment History →',
    },
    metadata: { verified: true, module: 'Payments' },
  },

  'payments.payment_methods': {
    id: 'kb_payment_methods',
    intentId: 'payments.payment_methods',
    category: 'payments',
    title: 'Accepted Payment Methods on Cikka',
    shortTitle: 'Accepted Payment Methods',
    responses: [
      'You can settle your credit card bills seamlessly via any installed UPI app with zero convenience charges:\n\n• Google Pay (GPay), PhonePe, Paytm UPI, and BHIM UPI\n• Any registered UPI ID (VPA)\n• Net Banking across all partner banks\n\nAll transactions are secured with 256-bit bank-grade encryption.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'How is my financial and card information protected?',
      'When are cashback and CI Points credited?',
    ],
    metadata: { verified: true, module: 'Payments' },
  },

  'payments.pending_status': {
    id: 'kb_payment_pending',
    intentId: 'payments.pending_status',
    category: 'payments',
    title: 'Bill Payment in Pending / Processing Status',
    shortTitle: 'Pending Payment Status',
    responses: [
      'When a bill payment status shows "Pending" or "Processing", your payment is currently awaiting final clearance acknowledgment from your card issuing bank.\n\n• Most pending payments confirm within 15–30 minutes.\n• If the bank gateway does not respond within 2 business hours, the transaction fails and auto-reversal triggers.\n• Do NOT make a duplicate payment while status is pending.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'Payment deducted but order failed?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'Check Live Status →',
    },
    metadata: { verified: true, module: 'Payments' },
  },

  // ── REWARDS & CI POINTS ──
  'rewards.redeem_points': {
    id: 'kb_redeem_points',
    intentId: 'rewards.redeem_points',
    category: 'rewards',
    title: 'How to Redeem CI Points',
    shortTitle: 'Redeeming CI Points',
    responses: [
      'You can redeem your earned CI Points directly at checkout across all eligible purchases in Cikka Mall and for exclusive brand vouchers in the Reward Store.\n\n• Redeem points directly from your Rewards Wallet at checkout.\n• Points apply toward product discounts and voucher redemptions.\n• Dynamic redemption discounts are calculated automatically during order payment.\n• You can monitor your active CI Points balance anytime in your Wallet tab.',
      'Earned CI Points are spendable directly against discounts in Cikka Mall and for e-gift cards in the Reward Store:\n\n• Tap "Use CI Points" at checkout to apply savings.\n• Digital brand vouchers are generated instantly with lifetime validity.\n• Track your current balance in your Wallet tab.',
    ],
    suggestedQuestions: [
      'When are cashback and CI Points credited?',
      'Do Reward Store gift cards or coupons expire?',
      'How do I buy a gift card?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Open Rewards Wallet →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.crediting_timeline': {
    id: 'kb_cashback_credit',
    intentId: 'rewards.crediting_timeline',
    category: 'rewards',
    title: 'When Cashback and CI Points Are Credited',
    shortTitle: 'Points Crediting Timeline',
    responses: [
      'Cashback and CI Points earned on bill payments are credited instantly to your Rewards Wallet immediately upon bank authorization.\n\n• For Cikka Mall purchases: CI Points credit upon order dispatch by the verified merchant.\n• You can check your live balance and history anytime in your Wallet tab.',
    ],
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'How long does a credit card bill payment take to settle?',
      'Where can I find my purchased gift cards?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Check Points Balance →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.gift_card_rules': {
    id: 'kb_gift_card_rules',
    intentId: 'rewards.gift_card_rules',
    category: 'rewards',
    title: 'Reward Store Gift Card Validity & Sharing',
    shortTitle: 'Gift Card Rules & Expiry',
    responses: [
      'Vouchers and brand gift cards redeemed on Cikka Reward Store never expire:\n\n• Lifetime validity: Your voucher code remains active until fully redeemed.\n• Zero fees: There are absolutely zero processing fees or service charges.\n• Bearer instrument: You can share the voucher number and PIN with family or friends via WhatsApp or SMS.\n• Can be viewed anytime in Profile > My Coupons.',
    ],
    suggestedQuestions: [
      'Can I get a refund for a purchased gift card?',
      'How do I redeem my CI Points?',
      'How do I check the balance of my gift card?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Open My Vouchers →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.gift_card_refund': {
    id: 'kb_gift_card_refund',
    intentId: 'rewards.gift_card_refund',
    category: 'rewards',
    title: 'Gift Card Refund and Cancellation Policy',
    shortTitle: 'Gift Card Cancellation Policy',
    responses: [
      'Once an e-gift card code and PIN have been generated, they cannot be cancelled, refunded, or exchanged for cash in accordance with brand partner regulations.\n\n• Because codes are revealed immediately upon redemption, transactions are final.\n• Gift cards carry lifetime validity, so you can use them anytime in the brand’s app or website.',
    ],
    suggestedQuestions: [
      'Do Reward Store gift cards or coupons expire?',
      'How do I check the balance of my gift card?',
      'How do I speak with a human support agent?',
    ],
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.check_balance': {
    id: 'kb_check_voucher_balance',
    intentId: 'rewards.check_balance',
    category: 'rewards',
    title: 'How to Check Gift Card Balance',
    shortTitle: 'Check Voucher Balance',
    responses: [
      'Once added to the partner brand’s official app or website (e.g. Swiggy Money, Amazon Pay, Myntra Credit, Zomato Wallet):\n\n• Your active balance is visible in the brand’s Wallet or Gift Cards section.\n• Some brand portals also provide an online voucher balance enquiry page by entering the 16-digit code and PIN.',
    ],
    suggestedQuestions: [
      'Where can I find my purchased gift cards?',
      'Do Reward Store gift cards or coupons expire?',
      'How do I redeem my CI Points?',
    ],
    metadata: { verified: true, module: 'Rewards' },
  },

  // ── ORDERS & CIKKA MALL ──
  'orders.track_order': {
    id: 'kb_order_tracking',
    intentId: 'orders.track_order',
    category: 'orders',
    title: 'Tracking Cikka Mall Orders & Gift Cards',
    shortTitle: 'Order Tracking & Delivery',
    responses: [
      'You can monitor the live transit timeline by opening Profile > My Orders & Redemptions.\n\n• For physical items: Track courier milestones with live dispatch updates.\n• For digital gift cards & vouchers: Codes are revealed instantly inside My Coupons with lifetime validity.\n• SMS and in-app notifications are sent at every transit milestone.',
    ],
    contextualFollowUps: {
      'how long': 'Standard delivery takes 3 to 5 business days depending on your pincode.',
      'cancel': 'You can cancel any physical order before merchant dispatch directly in My Orders.',
    },
    suggestedQuestions: [
      'What is the return and verification policy?',
      'How do I cancel my order?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'View My Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.cancellation': {
    id: 'kb_order_cancellation',
    intentId: 'orders.cancellation',
    category: 'orders',
    title: 'How to Cancel an Order on Cikka Mall',
    shortTitle: 'Order Cancellation Policy',
    responses: [
      'You can cancel an order directly from Profile > My Orders as long as the item has not been dispatched:\n\n• Tap on the order and select "Cancel Order".\n• 100% of your paid amount and redeemed CI Points are restored instantly upon cancellation.\n• Once an order is marked "Dispatched", you can decline delivery or initiate an easy return upon arrival.',
    ],
    suggestedQuestions: [
      'What is the return and verification policy?',
      'How do I track my order or gift card redemption?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Manage Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.return_refund': {
    id: 'kb_return_policy',
    intentId: 'orders.return_refund',
    category: 'orders',
    title: 'Return and Refund Policy for Cikka Mall',
    shortTitle: 'Returns & Refund Policy',
    responses: [
      'If you need to return an eligible Cikka Mall item, initiate a request via My Orders:\n\n1. Keep original packaging, warranty documentation, and tags intact.\n2. Once verified by the pickup executive, 100% of your redeemed CI Points are restored instantly to your wallet.\n3. Card payments refund to your original payment mode within 5–7 business days.',
    ],
    contextualFollowUps: {
      'how long': 'Points restore instantly upon pickup verification; banking refunds take 5 to 7 business days.',
      'damaged': 'For broken or wrong items, upload a photo in My Orders within 48 hours for immediate replacement.',
    },
    suggestedQuestions: [
      'How do I track my order or gift card redemption?',
      'How do I cancel my order?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Initiate Return in My Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.damaged_item': {
    id: 'kb_damaged_item',
    intentId: 'orders.damaged_item',
    category: 'orders',
    title: 'Damaged or Wrong Product Received',
    shortTitle: 'Damaged / Wrong Item Resolution',
    responses: [
      'If you received a defective, damaged, or incorrect item from Cikka Mall:\n\n1. Go to Profile > My Orders within 48 hours of delivery.\n2. Select the order and tap "Report Issue / Return".\n3. Attach a quick photo of the outer package and defective item.\n4. A free replacement or 100% points/money restoration will be initiated upon pickup verification.',
    ],
    suggestedQuestions: [
      'What is the return and verification policy?',
      'How do I speak with a human support agent?',
      'How do I track my order or gift card redemption?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Report in My Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  // ── ACCOUNT & SECURITY ──
  'account.security': {
    id: 'kb_security_protection',
    intentId: 'account.security',
    category: 'security',
    title: 'Financial & Card Data Protection',
    shortTitle: '256-bit Security & Tokenization',
    responses: [
      'Cikka protects your financial data using rigorous security protocols:\n\n• 256-bit bank-grade TLS encryption across all endpoints.\n• Full compliance with RBI Card-on-File Tokenization mandates: your sensitive card details and CVV are never stored in plain text on our servers.\n• NPCI certified and payment aggregator verified.',
    ],
    suggestedQuestions: [
      'How does Biometric and Device App Lock work?',
      'What payment methods can I use to pay card dues?',
      'How long does a credit card bill payment take to settle?',
    ],
    metadata: { verified: true, module: 'Security' },
  },

  'account.biometric_lock': {
    id: 'kb_biometric_lock',
    intentId: 'account.biometric_lock',
    category: 'security',
    title: 'Biometric and Device App Lock',
    shortTitle: 'Biometric & App Lock Protection',
    responses: [
      'When enabled in Security Settings or during onboarding, Cikka prompts your device biometric (Fingerprint, Face ID, or system passcode) every time the app opens from the background, preventing unauthorized access to your cards and wallet.',
    ],
    suggestedQuestions: [
      'How is my financial and card information protected?',
      'What payment methods can I use to pay card dues?',
      'How do I speak with a human support agent?',
    ],
    metadata: { verified: true, module: 'Security' },
  },

  'account.otp_issue': {
    id: 'kb_otp_issue',
    intentId: 'account.otp_issue',
    category: 'account',
    title: 'Troubleshooting OTP and Verification',
    shortTitle: 'OTP Verification Assistance',
    responses: [
      'If you are not receiving the OTP for login or payment authorization:\n\n• Check network reception and ensure DND SMS filters are disabled.\n• Wait 30 seconds and tap "Resend OTP".\n• Never share your 6-digit OTP with anyone, including Cikka representatives.\n• If the issue persists, try switching to mobile data or restart your phone.',
    ],
    suggestedQuestions: [
      'How is my financial and card information protected?',
      'How do I speak with a human support agent?',
      'How long does a credit card bill payment take to settle?',
    ],
    metadata: { verified: true, module: 'Account' },
  },

  'account.profile_update': {
    id: 'kb_profile_update',
    intentId: 'account.profile_update',
    category: 'account',
    title: 'Updating Profile Name, Email, or Address',
    shortTitle: 'Profile & Account Management',
    responses: [
      'You can update your personal account details anytime:\n\n• Profile Picture: Tap on your photo in the Profile tab to change.\n• Delivery Addresses: Add, edit, or remove addresses under Profile > Manage Addresses.\n• Registered Mobile & PAN: For regulatory safety, verified PAN numbers require human verification to modify.',
    ],
    suggestedQuestions: [
      'How does Biometric and Device App Lock work?',
      'How is my financial and card information protected?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Go to Profile Settings →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  // ── SELLER ECOSYSTEM ──
  'seller.onboarding': {
    id: 'kb_seller_onboarding',
    intentId: 'seller.onboarding',
    category: 'seller',
    title: 'Joining Cikka as a Merchant or Seller',
    shortTitle: 'Cikka Seller Portal Registration',
    responses: [
      'Brands and verified merchants can join the Cikka Seller Ecosystem:\n\n• Register via the Cikka Seller Portal Flow.\n• Provide GSTIN, trade license, and bank settlement account.\n• Once verified by our merchant team (typically 24–48 hours), you can list products directly in Cikka Mall categories.',
    ],
    suggestedQuestions: [
      'How long does product approval take for sellers?',
      'What payment methods can I use to pay card dues?',
      'How do I speak with a human support agent?',
    ],
    metadata: { verified: true, module: 'Seller' },
  },

  'seller.product_approval': {
    id: 'kb_seller_approval',
    intentId: 'seller.product_approval',
    category: 'seller',
    title: 'Seller Product Listing & Approval Timeline',
    shortTitle: 'Seller Product Approval',
    responses: [
      'Product listings submitted by partner sellers undergo catalog quality verification:\n\n• Verification SLA is 1 to 2 business days.\n• Compliance checks verify authentic imagery, MRP, barcode/SKU, and warranty policies.\n• Once approved, products become live instantly across Cikka Mall categories.',
    ],
    suggestedQuestions: [
      'Joining Cikka as a Merchant or Seller?',
      'What is the return and verification policy?',
      'How do I speak with a human support agent?',
    ],
    metadata: { verified: true, module: 'Seller' },
  },

  // ── HUMAN SUPPORT ──
  'support.human_agent': {
    id: 'kb_human_support',
    intentId: 'support.human_agent',
    category: 'support',
    title: 'Connecting with a Human Support Specialist',
    shortTitle: '24/7 Priority Support',
    responses: [
      'Our dedicated Cikka Support Team is on standby 24/7 to resolve complex queries or urgent escalations:\n\n• Tap the "Open Support Desk →" button below or visit Profile > Help & Support.\n• For urgent transaction queries, our priority cardholder line is always active at support@cikka.app.',
      'You can connect with a live customer care representative 24/7:\n\n• Tap below to open the dedicated Support Desk and create a high-priority ticket.\n• An executive will respond within minutes.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'Payment deducted but order failed?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Open Support Desk →',
    },
    metadata: { verified: true, module: 'Support' },
  },

  // ── SMALLTALK & GREETINGS ──
  'smalltalk.greeting': {
    id: 'kb_greeting',
    intentId: 'smalltalk.greeting',
    category: 'smalltalk',
    title: 'Help Center Greetings',
    shortTitle: 'Greeting',
    responses: [
      'Hello! How can I assist you today? You can ask me anything about credit card bill payments, Cikka Mall orders, CI Points, or account security.',
      'Hi there! Welcome to Cikka. How can I help you with your payments, rewards, or orders today?',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'When are cashback and CI Points credited?',
      'How do I redeem my CI Points?',
      'What payment methods can I use to pay card dues?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'smalltalk.gratitude': {
    id: 'kb_gratitude',
    intentId: 'smalltalk.gratitude',
    category: 'smalltalk',
    title: 'Gratitude Acknowledgement',
    shortTitle: 'You are welcome',
    responses: [
      'You are very welcome! Let me know if there is anything else I can help you with.',
      'Glad I could help! Feel free to ask if you have any more questions about Cikka.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'How do I redeem my CI Points?',
      'What is the return and verification policy?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  // ── FINTECH LITERACY (EDUCATIONAL) ──
  'fintech.what_is_bbps': {
    id: 'kb_what_is_bbps',
    intentId: 'fintech.what_is_bbps',
    category: 'fintech_literacy',
    title: 'What is Bharat BillPay (BBPS)?',
    shortTitle: 'About Bharat BillPay (BBPS)',
    responses: [
      'Bharat BillPay (BBPS) is an interoperable bill payment system driven by the National Payments Corporation of India (NPCI) and regulated by the Reserve Bank of India (RBI).\n\n• It guarantees reliable, instant bill payment settlements with a verifiable transaction reference (UTR).\n• All credit card settlements on Cikka route securely through official BBPS channels.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'What payment methods can I use to pay card dues?',
      'How is my financial and card information protected?',
    ],
    metadata: { verified: true, module: 'Fintech' },
  },

  'fintech.what_is_upi': {
    id: 'kb_what_is_upi',
    intentId: 'fintech.what_is_upi',
    category: 'fintech_literacy',
    title: 'What is Unified Payments Interface (UPI)?',
    shortTitle: 'About UPI Payments',
    responses: [
      'Unified Payments Interface (UPI) is India’s real-time payment system developed by NPCI that facilitates inter-bank peer-to-peer and merchant transactions instantly with zero processing fees on Cikka.',
    ],
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'How long does a credit card bill payment take to settle?',
      'How is my financial and card information protected?',
    ],
    metadata: { verified: true, module: 'Fintech' },
  },

  // ── 33. AMBASSADOR: CAPABILITIES & INTRO ──
  'ambassador.capabilities': {
    id: 'kb_ambassador_capabilities',
    intentId: 'ambassador.capabilities',
    category: 'smalltalk',
    title: 'Cikka AI Ambassador Capabilities',
    shortTitle: 'Ambassador Capabilities',
    responses: [
      'I am your personal Cikka AI Ambassador. I manage your entire Cikka journey and assist you directly with:\n\n• Cikka Pay: Check pending card dues, statement dates, and pay seamlessly via UPI with zero fees.\n• Cikka Mall: Track active orders live, inspect courier updates, check your cart, and manage returns.\n• Rewards & Cashback: View your live CI Points balance, withdrawable cashback, and tips to maximize earnings.\n• Instant Problem Resolution: Investigate failed transactions, track auto-reversals, and escalate urgent issues.\n\nAsk me anything like "What are my pending bills?", "Where is my order?", or "How many points do I have?" to get started!',
    ],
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
    metadata: { verified: true, module: 'Ambassador' },
  },

  // ── AMBASSADOR STATIC FALLBACK KNOWLEDGE ENTRIES ──
  'user.pending_bills': {
    id: 'kb_user_pending_bills',
    intentId: 'user.pending_bills',
    category: 'payments',
    title: 'Your Pending Credit Card Bills',
    shortTitle: 'Pending Bills',
    responses: [
      'Checking your linked credit cards: you can settle your upcoming statement dues directly on Cikka Pay with zero convenience charges via UPI and earn guaranteed CI Points and cashback!',
    ],
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'How long does a credit card bill payment take to settle?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'View Credit Cards →',
    },
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.active_orders': {
    id: 'kb_user_active_orders',
    intentId: 'user.active_orders',
    category: 'orders',
    title: 'Your Cikka Mall Orders',
    shortTitle: 'Order Tracking',
    responses: [
      'You can track the live status of all your Cikka Mall orders, dispatch details, and courier tracking numbers directly from your Orders page.',
    ],
    suggestedQuestions: [
      'Can I cancel an order after placing it?',
      'What if I receive a damaged product from Cikka Mall?',
      'How do I track my order or gift card redemption?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Track Orders Live →',
    },
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.reward_balance': {
    id: 'kb_user_reward_balance',
    intentId: 'user.reward_balance',
    category: 'rewards',
    title: 'Your Cikka Rewards & CI Points Balance',
    shortTitle: 'Rewards Balance',
    responses: [
      'You can check your available CI Points and withdrawable cashback in your Cikka Wallet anytime. Redeem your points for instant discounts on Cikka Mall or withdraw cashback directly to your bank account via UPI with zero fees.',
    ],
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
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.cart_status': {
    id: 'kb_user_cart_status',
    intentId: 'user.cart_status',
    category: 'orders',
    title: 'Your Cikka Mall Cart',
    shortTitle: 'Shopping Cart',
    responses: [
      'View the items saved in your Cikka Mall cart and proceed to checkout with exclusive member discounts and reward points redemption.',
    ],
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'How do I redeem my CI Points?',
      'Where is my order?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'mall-cart',
      label: 'View Cart & Checkout →',
    },
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.account_profile': {
    id: 'kb_user_account_profile',
    intentId: 'user.account_profile',
    category: 'account',
    title: 'Your Cikka Account Profile',
    shortTitle: 'Profile & Security',
    responses: [
      'Your Cikka account is secured with 256-bit bank-grade encryption and biometric authentication. You can manage your profile details, delivery addresses, and payment methods in Profile Settings.',
    ],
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
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.frustration_escalate': {
    id: 'kb_user_frustration_escalate',
    intentId: 'user.frustration_escalate',
    category: 'support',
    title: 'Priority Escalation Desk',
    shortTitle: 'Priority Escalation',
    responses: [
      'I completely understand your concern, and please rest assured: your money is 100% safe. Every transaction on Cikka is protected by RBI-authorized BBPS and NPCI protocols with automated bank reversals. You can also connect directly with our priority resolution desk.',
    ],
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
    metadata: { verified: true, module: 'Ambassador' },
  },

  'user.recommend_rewards': {
    id: 'kb_user_recommend_rewards',
    intentId: 'user.recommend_rewards',
    category: 'rewards',
    title: 'Maximize Your Cikka Rewards',
    shortTitle: 'Earn More Rewards',
    responses: [
      'Maximize your earnings by paying your monthly credit card bills on time via Cikka Pay to earn guaranteed CI Points and scratch cards, and shopping curated deals on Cikka Mall for instant cashback!',
    ],
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'When are cashback and CI Points credited?',
      'What is in my cart?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Explore Rewards →',
    },
    metadata: { verified: true, module: 'Ambassador' },
  },
};
