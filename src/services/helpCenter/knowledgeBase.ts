/**
 * Cikka Help Center - Authoritative Knowledge Base
 * 
 * Source of truth for local chatbot answers, verified timelines,
 * multi-phrase response variations, contextual follow-ups, and action hooks.
 * 
 * Strict Platform Invariants:
 * 1. NEVER disclose CI Points conversion rates or ratios (strictly restricted).
 * 2. Never ask for or expose OTP, UPI PIN, ATM PIN, or card CVV.
 * 3. Always maintain an empathetic, respectful, professional, reassuring tone.
 */

import { KnowledgeItem } from './types';

export const CIKKA_KNOWLEDGE_BASE: Record<string, KnowledgeItem> = {
  // ── 1. SMALLTALK & CASUAL CONVERSATION ──
  'smalltalk.greeting': {
    id: 'kb_greeting',
    intentId: 'smalltalk.greeting',
    category: 'smalltalk',
    title: 'Help Center Greetings',
    shortTitle: 'Greeting',
    responses: [
      'Hello! I am your personal Cikka AI Ambassador. How can I assist you today with your credit card payments, mall orders, wallet cashback, or rewards?',
      'Hey there! Great to connect with you. How can I help you manage your Cikka cards, track shipments, or check your CI Points today?',
      'Greetings! I am right here to help you with anything across Cikka Pay, Cikka Mall, and your Rewards. What is on your mind?',
    ],
    contextualFollowUps: {
      'how long': 'I can check any payment or delivery timeline for you! Which transaction or order are you asking about?',
      'what to do': 'You can ask me about your pending bills, track an order, or check your wallet balance.',
    },
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How do I redeem my CI Points?',
      'What can you do for me?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'smalltalk.how_are_you': {
    id: 'kb_how_are_you',
    intentId: 'smalltalk.how_are_you',
    category: 'smalltalk',
    title: 'Ambassador Status & Well-being',
    shortTitle: 'How Are You',
    responses: [
      'I am doing great and fully energized to help you with your Cikka experience! How are things with you, and how can I assist you today?',
      'All systems are running smoothly! Ready to help you settle bills with zero fees, track your orders, or optimize your rewards. How can I help you right now?',
    ],
    suggestedQuestions: [
      'What are my pending bills?',
      'How many CI Points do I have?',
      'Where is my order?',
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
      'You are very welcome! It is my pleasure to assist you. If you ever need anything else related to payments, orders, or rewards, I am always here for you.',
      'Always glad to help! Let me know if you need any more details or assistance with your Cikka journey.',
    ],
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How do I redeem my CI Points?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'smalltalk.compliment': {
    id: 'kb_compliment',
    intentId: 'smalltalk.compliment',
    category: 'smalltalk',
    title: 'Compliment Acknowledgement',
    shortTitle: 'Thank you for compliment',
    responses: [
      'Thank you so much! Our team is dedicated to giving you India’s finest fintech and shopping experience with guaranteed rewards and zero fees. We love having you with us!',
      'Thank you for your kind words! That truly makes our day. How can I assist you with your cards, rewards, or shopping today?',
    ],
    suggestedQuestions: [
      'How can I earn more rewards?',
      'What are today’s offers on Cikka Mall?',
      'How long does a credit card bill payment take to settle?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'smalltalk.farewell': {
    id: 'kb_farewell',
    intentId: 'smalltalk.farewell',
    category: 'smalltalk',
    title: 'Polite Farewell',
    shortTitle: 'Goodbye',
    responses: [
      'Goodbye! Have a wonderful day ahead. Whenever you have a question or need to pay a bill, I will be right here for you.',
      'Take care! Feel free to drop by anytime you need assistance with Cikka Pay or Cikka Mall.',
    ],
    suggestedQuestions: [
      'What are my pending bills?',
      'Where is my order?',
      'How do I redeem my CI Points?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'smalltalk.identity': {
    id: 'kb_identity',
    intentId: 'smalltalk.identity',
    category: 'smalltalk',
    title: 'About Cikka & AI Ambassador',
    shortTitle: 'About Cikka',
    responses: [
      'Cikka is India’s premier fintech and curated shopping platform designed to empower your financial journey:\n\n• **Cikka Pay**: Pay all your credit card and utility bills with 100% zero convenience fees and instant settlement via BBPS.\n• **Cikka Mall**: Shop curated, verified lifestyle and electronics brands with guaranteed cashback.\n• **Rewards**: Earn CI Points and real withdrawable rupee cashback on every single transaction.\n\nI am your dedicated AI Ambassador, built right into the app to take care of your queries and ensure you never have to wait for human support!',
    ],
    suggestedQuestions: [
      'What can you do for me?',
      'What payment methods can I use to pay card dues?',
      'How do I redeem my CI Points?',
    ],
    metadata: { verified: true, module: 'Smalltalk' },
  },

  'ambassador.capabilities': {
    id: 'kb_capabilities',
    intentId: 'ambassador.capabilities',
    category: 'smalltalk',
    title: 'AI Ambassador Capabilities',
    shortTitle: 'Bot Capabilities',
    responses: [
      'I am your personal Cikka AI Ambassador! Here is everything I can do for you right now:\n\n1. **Cikka Pay Assistance**: Check pending dues across your cards, explain statement timelines, guide instant zero-fee bill payments, and investigate transactions.\n2. **Cikka Mall Intelligence**: Track your active orders with live courier AWB updates, manage cancellations, and explain our 7-day return policy.\n3. **Rewards Management**: Show your CI Points and withdrawable wallet cashback balance, and guide you on maximizing your savings.\n4. **Security & Account**: Help you enable Biometric App Lock, update account details, verify KYC, and protect your privacy.\n5. **Instant Dispute Resolution**: Guide you through RBI-mandated auto-reversals and escalate urgent tickets directly to human specialists.',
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
    metadata: { verified: true, module: 'Smalltalk' },
  },

  // ── 2. PAYMENTS: CIKKA PAY & CREDIT CARDS ──
  'payments.bill_settlement': {
    id: 'kb_bill_settlement',
    intentId: 'payments.bill_settlement',
    category: 'payments',
    title: 'BBPS Credit Card Bill Settlement Timeline',
    shortTitle: 'Bill Settlement Timeline',
    responses: [
      'Credit card bill payments routed via the official Bharat BillPay (BBPS) network typically settle within 15 to 30 minutes with your issuing bank.\n\n• An official NPCI / BBPS reference number (UTR) is generated instantly in your Payment History.\n• If a bank experiences peak gateway delays, settlement is guaranteed within 2 business hours.\n• Even if your bank app takes until midnight to update its statement balance, the payment value date is recorded as the instant you paid on Cikka.',
    ],
    contextualFollowUps: {
      'how long': 'BBPS payments settle in 15 to 30 minutes, with a maximum SLA guarantee of 2 business hours.',
      'why': 'Bank server synchronization during peak hours can occasionally delay receipt. As long as your UTR number is generated, your payment is secure.',
      'my money': 'Your money is 100% safe. Every successful payment carries an official 12-digit BBPS UTR acknowledged by NPCI.',
    },
    suggestedQuestions: [
      'What if my payment is deducted but bill shows pending?',
      'What payment methods can I use to pay card dues?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'View Payment History →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.how_to_pay': {
    id: 'kb_how_to_pay',
    intentId: 'payments.how_to_pay',
    category: 'payments',
    title: 'How to Pay Credit Card Bill on Cikka',
    shortTitle: 'Pay Credit Card Bill',
    responses: [
      'Paying your credit card bill on Cikka Pay is effortless, 100% free, and takes under 30 seconds:\n\n1. Open the **Cards** tab at the bottom.\n2. Select your linked credit card or tap **+ Add Card** if not yet added.\n3. Verify your bill amount (or enter a custom amount).\n4. Choose your preferred UPI app (GPay, PhonePe, Paytm, CRED, BHIM) or Net Banking.\n5. Authorize the payment with your UPI PIN.\n\nOnce completed, you instantly receive your 12-digit BBPS UTR receipt, guaranteed CI Points, and a reward scratch card!',
    ],
    suggestedQuestions: [
      'Is there any convenience fee for bill payment?',
      'What payment methods can I use to pay card dues?',
      'What is minimum due vs total due?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Pay Card Bill Now →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.failed_transaction': {
    id: 'kb_payment_failed',
    intentId: 'payments.failed_transaction',
    category: 'payments',
    title: 'Payment Deducted but Transaction Failed',
    shortTitle: 'Failed Transaction Resolution',
    responses: [
      'Please do not worry — your money is 100% safe. When an amount is deducted from your bank but the bill status shows pending or failed, here is exactly what happens:\n\n1. **Banking Gateway Latency**: During peak hours, your bank and the NPCI switch take a few minutes to reconcile.\n2. **Automatic Settlement**: In 95% of cases, the payment automatically completes within 1 to 2 hours, and your BBPS UTR is generated.\n3. **RBI Auto-Reversal Guarantee**: If the transaction cannot be completed, the deducted funds are automatically reversed back to your source bank account within 2 to 5 business days as mandated by RBI.\n\nIf the status does not update within 2 hours, you can raise an instant ticket below with your bank transaction ID.',
    ],
    contextualFollowUps: {
      'how long': 'Bank auto-reversals take 2 to 5 business days depending on your issuing bank’s clearing cycle.',
      'what to do': 'Please note down your UPI reference/UTR number and check back in 1 hour. If still pending, tap below to raise a priority ticket.',
      'my money': 'Your money is completely safe and backed by RBI consumer protection guidelines. It will either settle or return to your account in full.',
    },
    suggestedQuestions: [
      'Where can I find the 12-digit BBPS UTR number?',
      'What if I paid twice for the same bill?',
      'How do I speak with a human support agent?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Raise Payment Ticket →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.duplicate_debit': {
    id: 'kb_duplicate_debit',
    intentId: 'payments.duplicate_debit',
    category: 'payments',
    title: 'Duplicate / Double Payment Debit',
    shortTitle: 'Duplicate Debit Resolution',
    responses: [
      'If you were debited twice for the same credit card bill, rest assured your funds are completely protected:\n\n• **Reconciliation System**: Our banking partner’s reconciliation engine automatically flags duplicate BBPS debits within 24 hours.\n• **Auto-Reversal**: The secondary excess payment will automatically be refunded back to your originating bank account within 2 to 4 business days.\n• If both payments settle on your card, the excess amount simply stays as a positive balance (credit surplus) on your credit card statement, reducing your next month’s bill.\n\nTap below to share your transaction details with our support desk for immediate tracking.',
    ],
    suggestedQuestions: [
      'When will the duplicate payment be refunded?',
      'Where is the UTR number for my transaction?',
      'How long does a credit card bill payment take to settle?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Report Duplicate Debit →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.supported_cards': {
    id: 'kb_supported_cards',
    intentId: 'payments.supported_cards',
    category: 'payments',
    title: 'Supported Credit Cards on Cikka',
    shortTitle: 'Supported Cards',
    responses: [
      'Cikka supports credit card bill payments across all major networks and banks in India:\n\n• **Supported Networks**: Visa, Mastercard, RuPay, American Express (Amex), and Diners Club.\n• **Supported Banks**: HDFC, SBI Card, ICICI Bank, Axis Bank, Kotak Mahindra, Federal Bank, RBL, IndusInd, PNB, Bank of Baroda, Standard Chartered, Yes Bank, IDFC FIRST, AU Small Finance, HSBC, and many more.\n\nAll payments are processed securely via the Bharat Bill Payment System (BBPS) with zero convenience fees!',
    ],
    suggestedQuestions: [
      'How to link a new credit card on Cikka?',
      'Is there any convenience fee for bill payment?',
      'What payment methods can I use to pay card dues?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'View Linked Cards →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.zero_convenience_fee': {
    id: 'kb_zero_fee',
    intentId: 'payments.zero_convenience_fee',
    category: 'payments',
    title: 'Zero Convenience Fee Guarantee',
    shortTitle: 'Zero Convenience Fees',
    responses: [
      'Yes, credit card bill payments on Cikka are 100% free of charge!\n\n• **Zero Platform Fees**: Unlike other apps that charge ₹2 to ₹3 per payment, Cikka charges ₹0.00.\n• **Zero Gateway Markups**: You pay exactly your statement due amount — not a single paisa extra.\n• **Plus Rewards**: In addition to zero fees, you earn guaranteed CI Points and reward scratch cards on every payment!',
    ],
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'When are cashback and CI Points credited?',
      'How long does a credit card bill payment take to settle?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Pay Bills With 0 Fees →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.minimum_due_vs_total': {
    id: 'kb_min_vs_total',
    intentId: 'payments.minimum_due_vs_total',
    category: 'payments',
    title: 'Minimum Due vs Total Amount Due',
    shortTitle: 'Min Due vs Total Due',
    responses: [
      'Understanding the difference is critical to protecting your financial health:\n\n• **Total Amount Due**: The complete balance billed during your billing cycle. Paying this in full ensures you pay **0% interest** and maintain a healthy credit score.\n• **Minimum Amount Due (MAD)**: Usually 5% of your total balance. Paying only the minimum due saves you from late payment penalties, **BUT** the remaining 95% balance attracts massive finance charges (36% to 48% APR) starting from the transaction date!\n\n**Recommendation**: Always pay the Total Due whenever possible to avoid high interest traps.',
    ],
    suggestedQuestions: [
      'When is my credit card due date?',
      'How long does a credit card bill payment take to settle?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Check My Dues →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.statement_vs_due_date': {
    id: 'kb_statement_vs_due',
    intentId: 'payments.statement_vs_due_date',
    category: 'payments',
    title: 'Statement Date vs Payment Due Date',
    shortTitle: 'Statement vs Due Date',
    responses: [
      'Here is how your credit card billing cycle works:\n\n1. **Statement Generation Date**: The specific date each month when your bank closes your monthly transaction statement and generates your bill.\n2. **Interest-Free Grace Period**: You get approximately 20 to 25 days from the statement date to settle your dues without any interest.\n3. **Payment Due Date**: The final deadline to clear your bill. Clearing your dues on or before this date ensures your payment is reported as on-time to CIBIL / Experian.\n\nCikka automatically tracks your due dates and sends smart alerts so you never miss a deadline!',
    ],
    suggestedQuestions: [
      'What are my pending bills?',
      'How long does a credit card bill payment take to settle?',
      'What payment methods can I use to pay card dues?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'View Statement Due Dates →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.card_linking': {
    id: 'kb_card_linking',
    intentId: 'payments.card_linking',
    category: 'payments',
    title: 'Linking a Credit Card on Cikka',
    shortTitle: 'Link Credit Card',
    responses: [
      'Adding your credit card to Cikka takes less than a minute and is 100% secure:\n\n1. Go to the **Cards** tab and tap **+ Add Card**.\n2. You can either use your camera to scan the card details automatically or enter the card number manually.\n3. Enter the cardholder name and expiry date.\n\n**Security Note**: In compliance with RBI tokenization and PCI-DSS standards, Cikka NEVER asks for or stores your 3-digit CVV number or your card PIN.',
    ],
    suggestedQuestions: [
      'Is my credit card data safe on Cikka?',
      'What if it says card already linked?',
      'How to delete a linked card?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Add New Card →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.delete_card': {
    id: 'kb_delete_card',
    intentId: 'payments.delete_card',
    category: 'payments',
    title: 'Deleting or Unlinking a Credit Card',
    shortTitle: 'Delete Credit Card',
    responses: [
      'You can easily remove any saved credit card at any time:\n\n1. Navigate to the **Cards** tab.\n2. Tap on the card you wish to remove to open its details.\n3. Tap the **Manage / Settings** option or the trash icon.\n4. Confirm **Remove Card**.\n\nOnce removed, all tokenized records associated with that card are permanently deleted from your app profile.',
    ],
    suggestedQuestions: [
      'How to link a new credit card?',
      'What are my pending bills?',
      'Is my card information stored safely?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Manage Cards →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.duplicate_card_alert': {
    id: 'kb_duplicate_card_alert',
    intentId: 'payments.duplicate_card_alert',
    category: 'payments',
    title: 'Card Already Linked Alert',
    shortTitle: 'Card Already Linked',
    responses: [
      'If you see an alert saying **"This card is already linked to an account"**, it means the card number is currently associated with an existing Cikka profile (e.g. linked with another mobile number).\n\n• For security reasons, a credit card can only be active on one Cikka profile at a time.\n• If you previously registered with another phone number, please log in with that number to unlink the card first.\n• If you need help transferring it to your current account, tap below to contact our Priority Concierge team.',
    ],
    suggestedQuestions: [
      'How do I speak with a human support agent?',
      'How to delete a credit card?',
      'Is my card data safe?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Contact Support →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.payment_methods': {
    id: 'kb_payment_methods',
    intentId: 'payments.payment_methods',
    category: 'payments',
    title: 'Supported Payment Modes for Bill Payment',
    shortTitle: 'Payment Methods',
    responses: [
      'You can pay your credit card and utility dues using any of the following fast, secure payment modes:\n\n• **UPI Apps**: Google Pay, PhonePe, Paytm, CRED, Amazon Pay, BHIM, and any installed banking UPI app.\n• **UPI Collect / VPA**: Enter your UPI ID (e.g., yourname@okhdfcbank) to receive an instant payment request.\n• **Net Banking**: Supported across all major Indian banks for seamless direct debit.\n\nAll modes enjoy our **Zero Convenience Fee** guarantee and instant BBPS confirmation.',
    ],
    suggestedQuestions: [
      'Is there any convenience fee for bill payment?',
      'How long does a credit card bill payment take to settle?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'cards',
      label: 'Pay Card Bills →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.utr_receipt': {
    id: 'kb_utr_receipt',
    intentId: 'payments.utr_receipt',
    category: 'payments',
    title: 'BBPS UTR Number & Payment Receipts',
    shortTitle: 'UTR Number & Receipts',
    responses: [
      'Every bill payment on Cikka generates an official 12-digit **Unique Transaction Reference (UTR)** recognized by NPCI and your issuing bank:\n\n1. Go to the **Profile** tab.\n2. Tap **Payment History**.\n3. Tap on the relevant transaction to view its full receipt, including date, time, bank name, card last-4, and the 12-digit BBPS UTR number.\n4. You can also tap **Download Receipt** to save an official PDF for your records.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'What if my payment is deducted but bill shows pending?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'payment-history',
      label: 'View Payment History →',
    },
    metadata: { verified: true, module: 'BillPay' },
  },

  'payments.credit_score': {
    id: 'kb_credit_score',
    intentId: 'payments.credit_score',
    category: 'payments',
    title: 'Credit Score & CIBIL Impact',
    shortTitle: 'Credit Score Impact',
    responses: [
      'Paying your credit card bills on time through Cikka directly benefits your credit score:\n\n• **On-Time Settlement Reporting**: 35% of your CIBIL/Experian score is determined by on-time payment track record. Cikka ensures timely BBPS settlement so no late marks appear on your bureau.\n• **Smart Due Alerts**: Cikka alerts you well before statement due dates to help maintain a spotless record.\n• **Credit Limit Upgrades**: Consistent on-time payments make you eligible for automatic credit limit increases and pre-approved loans from your bank.',
    ],
    suggestedQuestions: [
      'What is minimum due vs total due?',
      'How long does a credit card bill payment take to settle?',
      'What are my pending bills?',
    ],
    metadata: { verified: true, module: 'BillPay' },
  },

  // ── 3. BBPS & UTILITY BILLS ──
  'bbps.electricity': {
    id: 'kb_electricity',
    intentId: 'bbps.electricity',
    category: 'bbps',
    title: 'Electricity Bill Payment via BBPS',
    shortTitle: 'Electricity Bill',
    responses: [
      'You can pay electricity bills across India on Cikka with zero platform fees via Setu BBPS:\n\n1. Go to the **Pay** tab and select **Electricity** (or **Torrent Power**).\n2. Choose your electricity board (e.g. BESCOM, Tata Power, Adani Electricity, BSES Rajdhani/Yamuna, WBSEDCL, Torrent Power, UPPCL, etc.).\n3. Enter your Consumer / CA / Account Number.\n4. Cikka fetches your live bill via BBPS. Review and pay with UPI to earn guaranteed CI Points and cashback!',
    ],
    suggestedQuestions: [
      'Are there any convenience fees on electricity bills?',
      'How long does electricity bill payment take to reflect?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'electricity',
      label: 'Pay Electricity Bill →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.mobile_recharge': {
    id: 'kb_mobile_recharge',
    intentId: 'bbps.mobile_recharge',
    category: 'bbps',
    title: 'Mobile Postpaid Bill Payment',
    shortTitle: 'Mobile Postpaid',
    responses: [
      'Cikka supports instant **Mobile Postpaid** bill payments via BBPS with zero convenience fees:\n\n1. Open the **Pay** tab and tap **Mobile Postpaid**.\n2. Select your telecom operator (Jio, Airtel, Vodafone Idea / Vi, or BSNL).\n3. Enter your 10-digit postpaid mobile number to fetch your live due amount.\n4. Pay securely via UPI and earn guaranteed CI Points and scratch cards.',
    ],
    suggestedQuestions: [
      'How to pay electricity bills on Cikka?',
      'How do I redeem my CI Points?',
      'Where can I find my BBPS UTR receipt?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'mobile-recharge',
      label: 'Pay Mobile Postpaid →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.dth': {
    id: 'kb_dth',
    intentId: 'bbps.dth',
    category: 'bbps',
    title: 'DTH Recharge on Cikka',
    shortTitle: 'DTH Recharge',
    responses: [
      'Recharge your DTH connection in seconds with zero convenience fees on Cikka:\n\n• Supported operators: Tata Play (Tata Sky), Airtel Digital TV, Dish TV, Sun Direct, and D2H.\n• Open **Pay → DTH**, select your operator, enter your Subscriber ID / Registered Mobile Number, pick an amount, and pay via UPI for instant activation.',
    ],
    suggestedQuestions: [
      'How to recharge FASTag on Cikka?',
      'When are cashback and CI Points credited?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'dth',
      label: 'Recharge DTH →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.fastag': {
    id: 'kb_fastag',
    intentId: 'bbps.fastag',
    category: 'bbps',
    title: 'FASTag Recharge via BBPS',
    shortTitle: 'FASTag Recharge',
    responses: [
      'Recharge your FASTag seamlessly before hitting the highway:\n\n1. Open the **Pay** tab and select **FASTag**.\n2. Choose your issuing bank (e.g. ICICI Bank, SBI, HDFC Bank, Axis Bank, IDFC FIRST, Kotak, etc.).\n3. Enter your Vehicle Registration Number.\n4. Enter your recharge amount and pay via UPI. Your toll balance is updated instantly!',
    ],
    suggestedQuestions: [
      'How to pay electricity bill?',
      'When are cashback and CI Points credited?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'fastag',
      label: 'Recharge FASTag →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.gas_water_broadband': {
    id: 'kb_gas_water_broadband',
    intentId: 'bbps.gas_water_broadband',
    category: 'bbps',
    title: 'Gas, Water, Broadband & Cable TV Bills',
    shortTitle: 'Utility Bills',
    responses: [
      'You can settle all your household utilities under the **Pay** tab on Cikka:\n\n• **Piped Gas (PNG)**: IGL, MGL, Adani Total Gas, Gujarat Gas, etc.\n• **Water Boards**: Delhi Jal Board, Bangalore Water (BWSSB), MCGM Mumbai, Hyderabad Water, etc.\n• **Broadband & Landline**: JioFiber, Airtel Xstream, ACT Fibernet, Hathway, BSNL Broadband, and Landline Postpaid.\n• **Cable TV**: Hathway, DEN, Asianet, and more.\n\nAll payments are free of convenience charges and backed by official BBPS receipts.',
    ],
    suggestedQuestions: [
      'How to pay electricity bills on Cikka?',
      'Are there any convenience fees on bill payments?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'pay-see-all',
      label: 'Browse All Billers →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.lpg_cylinder': {
    id: 'kb_lpg_cylinder',
    intentId: 'bbps.lpg_cylinder',
    category: 'bbps',
    title: 'LPG Gas Cylinder Booking via BBPS',
    shortTitle: 'Book Cylinder',
    responses: [
      'You can book and pay for your LPG cooking gas cylinder directly on Cikka:\n\n1. Go to the **Pay** tab and select **Book Cylinder** (or **LPG Gas**).\n2. Choose your provider (Indane, HP Gas, or Bharat Gas).\n3. Enter your Registered Mobile Number or 17-digit LPG ID to fetch your booking details.\n4. Complete payment via UPI and receive an instant BBPS confirmation receipt.',
    ],
    suggestedQuestions: [
      'How to pay electricity bills on Cikka?',
      'Where can I find my BBPS UTR receipt?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'book-cylinder',
      label: 'Book Cylinder →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  'bbps.loan_insurance': {
    id: 'kb_loan_insurance',
    intentId: 'bbps.loan_insurance',
    category: 'bbps',
    title: 'Loan EMI, Insurance & Civic Payments',
    shortTitle: 'Finance & Civic Bills',
    responses: [
      'Beyond utilities, Cikka’s BBPS Pay hub also supports finance, travel, and civic payments:\n\n• **Finance**: Loan Repayment (EMIs), Insurance premiums (LIC, Health & Life), Recurring Deposits, and Mutual Funds.\n• **Travel & Commute**: FASTag, Metro Card recharge, and EV Charging.\n• **Civic & Housing**: Municipal Taxes and Housing Society dues.\n\nAll transactions are processed via NPCI-backed Setu BBPS with instant receipts in Payment History.',
    ],
    suggestedQuestions: [
      'Where can I find my BBPS UTR receipt?',
      'What if my payment is deducted but bill shows pending?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'pay-see-all',
      label: 'Explore All Services →',
    },
    metadata: { verified: true, module: 'BBPS' },
  },

  // ── 4. CIKKA MALL & ORDERS ──
  'orders.track_order': {
    id: 'kb_order_tracking',
    intentId: 'orders.track_order',
    category: 'orders',
    title: 'Tracking Cikka Mall Orders',
    shortTitle: 'Track Order',
    responses: [
      'You can track your Cikka Mall orders live directly within the app:\n\n1. Open the **Orders** tab or your Profile.\n2. Tap on your active order to see its live progress: **Confirmed → Packed → Shipped → Out for Delivery → Delivered**.\n3. Once dispatched, an official tracking AWB link from our courier partners (BlueDart, Delhivery, Shadowfax, or DTDC) is provided for real-time GPS tracking.\n\nYou also receive SMS and WhatsApp tracking updates as soon as your parcel is out for delivery.',
    ],
    contextualFollowUps: {
      'how long': 'Orders are typically delivered within 2 to 3 business days in metros, and 4 to 6 business days across other cities.',
      'where is': 'You can view real-time location and AWB updates by tapping on your order in the Orders tab.',
      'cancel': 'You can cancel an order with 1 tap anytime before it has been dispatched from the warehouse.',
    },
    suggestedQuestions: [
      'What is the standard delivery timeline for orders?',
      'How can I cancel my order before dispatch?',
      'What is Cikka Mall’s return policy?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'View My Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.delivery_timeline': {
    id: 'kb_delivery_timeline',
    intentId: 'orders.delivery_timeline',
    category: 'orders',
    title: 'Cikka Mall Delivery Timelines',
    shortTitle: 'Delivery Timelines',
    responses: [
      'Here are our standard delivery timelines for Cikka Mall purchases:\n\n• **Tier 1 & Metro Cities** (Delhi NCR, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Pune): **2 to 3 business days**.\n• **Rest of India**: **4 to 6 business days**.\n\nAll shipments are fulfilled by India’s premier logistics providers (BlueDart, Delhivery, Shadowfax) with complete doorstep verification.',
    ],
    suggestedQuestions: [
      'Where is my order?',
      'How can I change my delivery address?',
      'What is Cikka Mall’s return policy?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Track Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.cancellation': {
    id: 'kb_order_cancellation',
    intentId: 'orders.cancellation',
    category: 'orders',
    title: 'Order Cancellation Policy',
    shortTitle: 'Cancel Order',
    responses: [
      'You can easily cancel an order on Cikka Mall before it is dispatched:\n\n1. Go to **Orders**.\n2. Select the order you wish to cancel.\n3. Tap **Cancel Order** and select your reason.\n\n**Refund Processing**:\n• If you paid via UPI or Card, the refund is initiated immediately and returns to your source bank within 2 to 4 business days.\n• Any CI Points applied at checkout are credited back to your points balance instantly!',
    ],
    contextualFollowUps: {
      'how long': 'Refunds for cancelled orders reflect in 2 to 4 business days, while CI Points return instantly.',
      'after shipping': 'If the order has already shipped, you cannot cancel in-app, but you can simply decline delivery at your doorstep for a full refund.',
    },
    suggestedQuestions: [
      'When will I get my refund after cancellation?',
      'What is Cikka Mall’s return policy?',
      'Where is my order?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Manage Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.return_refund': {
    id: 'kb_return_refund',
    intentId: 'orders.return_refund',
    category: 'orders',
    title: '7-Day Return & Replacement Policy',
    shortTitle: 'Returns & Refunds',
    responses: [
      'Cikka Mall provides a transparent **7-Day Hassle-Free Return & Replacement Policy**:\n\n• **Eligibility**: Products that are damaged, defective, wrong size, or incorrect upon delivery are eligible for free return or exchange within 7 days of delivery.\n• **Pickup**: Free doorstep reverse pickup is scheduled within 24 to 48 hours.\n• **Refund Timeline**: Once the product passes quality check at our warehouse, your full refund is credited to your original payment method within 2 to 4 business days (or instant refund to your Cikka Wallet).',
    ],
    contextualFollowUps: {
      'how long': 'Doorstep pickup takes 24–48 hours, and refund takes 2–4 business days post-inspection.',
      'condition': 'Please ensure original product tags, packaging, and accessories are intact when handing over the package.',
    },
    suggestedQuestions: [
      'How do I schedule a return pickup?',
      'What if I received a damaged or wrong product?',
      'When will my refund be credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Request Return →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.return_pickup': {
    id: 'kb_return_pickup',
    intentId: 'orders.return_pickup',
    category: 'orders',
    title: 'Return Pickup Scheduling & Process',
    shortTitle: 'Return Pickup',
    responses: [
      'Once you initiate a return request in the app, here is how the pickup happens:\n\n1. A courier executive from Delhivery or BlueDart is assigned within 24 to 48 hours.\n2. You will receive an SMS with the pickup date and courier agent’s verification code.\n3. Keep the item ready in its original brand box with all tags and accessories.\n4. Hand it over to the agent and receive a physical or digital pickup receipt.\n\nYour refund is automatically triggered as soon as the package is scanned at the hub!',
    ],
    suggestedQuestions: [
      'What is Cikka Mall’s return policy?',
      'When will my refund be credited?',
      'Where is my order?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'Check Return Status →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.damaged_item': {
    id: 'kb_damaged_item',
    intentId: 'orders.damaged_item',
    category: 'orders',
    title: 'Damaged or Defective Product Received',
    shortTitle: 'Damaged Item Support',
    responses: [
      'We deeply apologize if your item arrived damaged or defective. We will resolve this for you with top priority:\n\n1. Go to **Orders** and tap the delivered item.\n2. Tap **Report Issue / Replace Item**.\n3. Upload 1 or 2 quick photos of the damage or defect.\n4. Choose whether you want an **instant free replacement** or a **full refund**.\n\nOur team approves replacement dispatches within 4 hours, and our courier will collect the damaged item at zero cost to you.',
    ],
    suggestedQuestions: [
      'How do I request a replacement or return?',
      'How do I speak with a human support agent?',
      'When will my refund be credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Report Damaged Item →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.change_address': {
    id: 'kb_change_address',
    intentId: 'orders.change_address',
    category: 'orders',
    title: 'Changing Delivery Address for Orders',
    shortTitle: 'Change Address',
    responses: [
      'Can you change your delivery address for an active order?\n\n• **Before Dispatch**: Yes! Go to Orders, tap your order details, and tap **Edit Shipping Address**.\n• **After Dispatch**: Once an order is with the courier partner, the delivery address cannot be edited directly in-app due to logistics routing. However, you can tap below to connect with our support team, and we can instruct the courier hub before out-for-delivery.\n• Alternatively, you can decline delivery and re-order to your new address.',
    ],
    suggestedQuestions: [
      'How do I cancel my order?',
      'Where is my order?',
      'How to manage saved addresses in profile?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'View Order Details →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  'orders.invoice_download': {
    id: 'kb_invoice_download',
    intentId: 'orders.invoice_download',
    category: 'orders',
    title: 'Downloading GST Invoices for Orders',
    shortTitle: 'Download Invoice',
    responses: [
      'Official GST tax invoices are generated automatically for every purchase on Cikka Mall:\n\n1. Open the **Orders** tab.\n2. Select the completed/delivered order.\n3. Tap **Download Invoice (PDF)**.\n\nThe invoice includes full GSTIN details, HSN codes, and seller information, making it valid for business input tax credit (ITC) and manufacturer brand warranty claims.',
    ],
    suggestedQuestions: [
      'Where is my order?',
      'What is Cikka Mall’s return policy?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'orders',
      label: 'View Invoices in Orders →',
    },
    metadata: { verified: true, module: 'Mall' },
  },

  // ── 5. REWARDS, CI POINTS & WALLET ──
  'rewards.earn_points': {
    id: 'kb_earn_points',
    intentId: 'rewards.earn_points',
    category: 'rewards',
    title: 'How to Earn CI Points on Cikka',
    shortTitle: 'Earn CI Points',
    responses: [
      'You earn guaranteed CI Points across every activity in the Cikka ecosystem:\n\n1. **Credit Card Bill Payments**: Settle your monthly credit card statements on Cikka Pay to earn guaranteed CI Points and reward scratch cards on every transaction.\n2. **Utility & BBPS Payments**: Recharge mobile, DTH, FASTag, and pay electricity bills to stack points.\n3. **Curated Shopping on Cikka Mall**: Earn bonus CI Points and instant rupee cashback on every completed order.\n\nKeep paying and shopping through Cikka to boost your member tier and unlock higher milestone rewards!',
    ],
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'When are cashback and CI Points credited?',
      'How to withdraw wallet cashback to my bank?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'rewards',
      label: 'View Rewards Dashboard →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.redeem_points': {
    id: 'kb_redeem_points',
    intentId: 'rewards.redeem_points',
    category: 'rewards',
    title: 'Redeeming CI Points on Cikka Mall',
    shortTitle: 'Redeem CI Points',
    responses: [
      'You can redeem your accumulated CI Points for instant discounts across Cikka Mall:\n\n1. Browse your favorite lifestyle, electronics, and fashion items on **Cikka Mall**.\n2. Add them to your cart and proceed to Checkout.\n3. On the payment summary screen, simply toggle **Apply CI Points**.\n4. Your order total will be discounted instantly before completing payment!\n\n*(Note: CI Points can also be used in the Reward Store to unlock exclusive brand vouchers!)*',
    ],
    suggestedQuestions: [
      'When are cashback and CI Points credited?',
      'How to withdraw wallet cashback to my bank?',
      'Do CI Points ever expire?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'mall',
      label: 'Shop on Cikka Mall →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.crediting_timeline': {
    id: 'kb_crediting_timeline',
    intentId: 'rewards.crediting_timeline',
    category: 'rewards',
    title: 'When Cashback & CI Points Are Credited',
    shortTitle: 'Rewards Crediting Timeline',
    responses: [
      'Here are our guaranteed crediting timelines:\n\n• **Credit Card & Utility Bill Payments**: CI Points and scratch cards are credited **instantly** the moment your BBPS payment is confirmed.\n• **Cikka Mall Purchases**: Instant provisional cashback is credited right away. Final withdrawable cashback activates upon completion of the 7-day return window.\n• **Reward Scratch Cards**: As soon as you scratch your card in the Rewards tab, the rupee cashback is added directly into your Cikka Wallet.',
    ],
    suggestedQuestions: [
      'How to withdraw wallet cashback to my bank?',
      'How do I redeem my CI Points?',
      'Where can I check my reward balance?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Open Cikka Wallet →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.wallet_cashback': {
    id: 'kb_wallet_cashback',
    intentId: 'rewards.wallet_cashback',
    category: 'rewards',
    title: 'Cikka Wallet Cashback Explained',
    shortTitle: 'Wallet Cashback',
    responses: [
      'Your Cikka Wallet balance represents **real rupee currency** earned from bill payments, scratch cards, and shopping:\n\n• **Difference from CI Points**: CI Points are shopping reward points applied for discounts on Cikka Mall. Wallet cashback is actual INR money!\n• **Transfer to Bank**: You can transfer your wallet cashback directly to any bank account via your UPI ID with **zero withdrawal fees**.\n• **Bill Payments**: You can also use your wallet balance towards your next credit card or utility bill payment.',
    ],
    suggestedQuestions: [
      'How to withdraw wallet cashback to my bank via UPI?',
      'How do I redeem my CI Points?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'View Wallet Balance →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.cashback_withdrawal': {
    id: 'kb_cashback_withdrawal',
    intentId: 'rewards.cashback_withdrawal',
    category: 'rewards',
    title: 'Withdrawing Wallet Cashback to Bank via UPI',
    shortTitle: 'Withdraw Cashback',
    responses: [
      'Withdrawing your wallet cashback to your personal bank account is completely free and instant:\n\n1. Open the **Wallet** tab.\n2. Tap **Withdraw to Bank**.\n3. Enter your verified UPI ID (VPA) (e.g. `yourname@oksbi` or `yourname@paytm`).\n4. Confirm the amount you want to withdraw.\n5. Tap **Withdraw Now**.\n\nThe funds are credited to your linked bank account via IMPS/UPI instantly with **0% transfer fees**!',
    ],
    suggestedQuestions: [
      'When are cashback and CI Points credited?',
      'What are my pending bills?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Withdraw to UPI →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.scratch_cards': {
    id: 'kb_scratch_cards',
    intentId: 'rewards.scratch_cards',
    category: 'rewards',
    title: 'Reward Scratch Cards & Mystery Boxes',
    shortTitle: 'Scratch Cards',
    responses: [
      'Every time you settle a credit card bill or utility recharge on Cikka, you unlock an exclusive reward scratch card:\n\n• **How to Claim**: Go to the **Rewards** tab, tap on any unlocked scratch card, and swipe across to reveal your prize.\n• **Prizes**: Guaranteed cash rewards credited directly to your wallet, bonus CI Points, or partner discount coupons.\n• **Validity**: Unscratched cards remain valid for 30 days from the payment date.',
    ],
    suggestedQuestions: [
      'When are cashback and CI Points credited?',
      'How do I redeem my CI Points?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'rewards',
      label: 'Open Reward Cards →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.gift_card_rules': {
    id: 'kb_gift_cards',
    intentId: 'rewards.gift_card_rules',
    category: 'rewards',
    title: 'Brand Gift Cards & Hubble Vouchers',
    shortTitle: 'Gift Card Rules',
    responses: [
      'The Cikka Reward Store offers instant digital vouchers for India’s top brands (Amazon, Flipkart, Swiggy, Zomato, Myntra, Uber, Nykaa, MakeMyTrip):\n\n• **Instant Delivery**: Your 16-digit voucher code and PIN are generated immediately upon redemption.\n• **Validity**: Brand vouchers typically carry a 12-month validity period from the date of issue.\n• **How to Redeem**: Copy the voucher code and paste it in the Gift Card section on the respective merchant’s app or website.',
    ],
    suggestedQuestions: [
      'Can I cancel or refund a gift card?',
      'How to withdraw wallet cashback to my bank?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'reward-store',
      label: 'Explore Gift Cards →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.gift_card_refund': {
    id: 'kb_gift_card_refund',
    intentId: 'rewards.gift_card_refund',
    category: 'rewards',
    title: 'Gift Card Cancellation & Refund Policy',
    shortTitle: 'Gift Card Refunds',
    responses: [
      'Due to banking and merchant security protocols, digital brand vouchers and gift cards **cannot be cancelled, returned, or refunded** once the secret code or PIN has been revealed.\n\n• Please verify your chosen brand, denomination, and terms before confirming.\n• If a code shows as invalid on the brand app, please take a screenshot of the error message and tap below to contact support — we will verify the code activation with the issuing brand.',
    ],
    suggestedQuestions: [
      'How to use brand gift cards and vouchers?',
      'How to withdraw wallet cashback to my bank?',
      'How do I redeem my CI Points?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'reward-store',
      label: 'Reward Store →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.check_balance': {
    id: 'kb_check_balance',
    intentId: 'rewards.check_balance',
    category: 'rewards',
    title: 'Checking Points & Wallet Balance',
    shortTitle: 'Check Balance',
    responses: [
      'You can check your live reward balance anytime:\n\n• **CI Points**: Visible at the top of the **Rewards** tab and on your Profile dashboard.\n• **Wallet Cash**: Tap the **Wallet** tab at the bottom to see your total withdrawable rupee cash balance and lifetime earnings history.',
    ],
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'How to withdraw wallet cashback to my bank?',
      'When are cashback and CI Points credited?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'wallet',
      label: 'Check Wallet & Points →',
    },
    metadata: { verified: true, module: 'Rewards' },
  },

  'rewards.points_expiry': {
    id: 'kb_points_expiry',
    intentId: 'rewards.points_expiry',
    category: 'rewards',
    title: 'CI Points Expiry & Validity Policy',
    shortTitle: 'Points Validity',
    responses: [
      'Your CI Points stay safe and active as long as you use Cikka regularly!\n\n• **Active Validity**: CI Points do not expire as long as you perform at least one transaction (credit card bill, utility payment, or mall purchase) once every 12 months.\n• If there is zero activity on your account for 12 consecutive months, inactive points may lapse in accordance with platform reward terms.',
    ],
    suggestedQuestions: [
      'How do I redeem my CI Points?',
      'How can I earn more rewards?',
      'What are today’s offers on Cikka Mall?',
    ],
    metadata: { verified: true, module: 'Rewards' },
  },

  // ── 6. ACCOUNT, KYC & SECURITY ──
  'account.security': {
    id: 'kb_security',
    intentId: 'account.security',
    category: 'security',
    title: 'Cikka Bank-Grade Security & Encryption',
    shortTitle: 'Security & Privacy',
    responses: [
      'Your security is our absolute highest priority. Cikka implements multi-layered bank-grade protection:\n\n• **256-bit AES Encryption**: All network requests and personal data are encrypted end-to-end with TLS 1.3.\n• **PCI-DSS Level 1 & RBI Tokenization**: We never store sensitive card details (like CVV or ATM PIN). Card numbers are tokenized in compliance with RBI guidelines.\n• **Biometric Security**: Built-in Fingerprint and Face ID authentication keeps your app protected at all times.\n• **Zero Sharing**: We never sell or share your personal financial information with third-party telemarketers.',
    ],
    suggestedQuestions: [
      'How does biometric app lock work?',
      'Why is PAN verification required for KYC?',
      'What happens if my payment fails?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'security-settings',
      label: 'Security Settings →',
    },
    metadata: { verified: true, module: 'Security' },
  },

  'account.biometric_lock': {
    id: 'kb_biometric_lock',
    intentId: 'account.biometric_lock',
    category: 'security',
    title: 'Biometric App Lock (Fingerprint & Face ID)',
    shortTitle: 'Biometric Lock',
    responses: [
      'You can secure the Cikka app so only your fingerprint or Face ID can open it:\n\n1. Go to the **Profile** tab.\n2. Tap **Security Settings**.\n3. Toggle on **Biometric App Lock** (Fingerprint / Face ID).\n4. Authenticate once with your phone’s biometric sensor.\n\nFrom then on, the app requires your biometric scan every time it is launched, preventing unauthorized access even if your phone is unlocked.',
    ],
    suggestedQuestions: [
      'Is my credit card data safe on Cikka?',
      'How to update registered mobile number?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'security-settings',
      label: 'Toggle Biometric Lock →',
    },
    metadata: { verified: true, module: 'Security' },
  },

  'account.otp_issue': {
    id: 'kb_otp_issue',
    intentId: 'account.otp_issue',
    category: 'account',
    title: 'Troubleshooting OTP Not Received',
    shortTitle: 'OTP Issues',
    responses: [
      'If you are having trouble receiving your 6-digit OTP SMS:\n\n1. **Check Signal**: Ensure your phone has active mobile network reception and SMS validity.\n2. **DND Filters**: Check your SMS spam / blocked folder in case your telecom operator filtered banking SMS.\n3. **Wait & Resend**: Wait for the 30-second timer to expire, then tap **Resend OTP via SMS** or **Get OTP via WhatsApp**.\n4. **Restart**: A quick toggle of Airplane Mode often clears stuck network queues.',
    ],
    suggestedQuestions: [
      'How to update registered mobile number?',
      'How do I speak with a human support agent?',
      'Is my account secure?',
    ],
    metadata: { verified: true, module: 'Account' },
  },

  'account.profile_update': {
    id: 'kb_profile_update',
    intentId: 'account.profile_update',
    category: 'account',
    title: 'Updating Personal Profile Details',
    shortTitle: 'Update Profile',
    responses: [
      'You can update your personal information directly in your profile:\n\n1. Open the **Profile** tab.\n2. Tap **Edit Profile** at the top.\n3. Update your full name, profile picture, gender, or date of birth.\n4. Tap **Save Changes**.',
    ],
    suggestedQuestions: [
      'How to change registered mobile number?',
      'How to change email address?',
      'How to manage saved delivery addresses?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Edit Profile →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  'account.change_phone': {
    id: 'kb_change_phone',
    intentId: 'account.change_phone',
    category: 'account',
    title: 'Changing Registered Mobile Number',
    shortTitle: 'Change Mobile Number',
    responses: [
      'Because your mobile number is tied directly to your financial identity and BBPS card linking, updating it requires two-factor verification:\n\n1. Go to **Profile** > **Account Settings**.\n2. Tap **Change Phone Number**.\n3. Enter your new mobile number.\n4. Verify OTP on both your current registered number and your new number.\n\nOnce verified, all your linked cards, rewards, and order history transfer automatically to your new number.',
    ],
    suggestedQuestions: [
      'How to update email address?',
      'Why is PAN verification required?',
      'How to enable biometric app lock?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Update Phone in Profile →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  'account.change_email': {
    id: 'kb_change_email',
    intentId: 'account.change_email',
    category: 'account',
    title: 'Changing Registered Email Address',
    shortTitle: 'Change Email',
    responses: [
      'To update the email address where your order invoices and payment receipts are sent:\n\n1. Go to **Profile** > **Edit Profile**.\n2. Tap on the **Email Address** field.\n3. Enter your new email and tap **Send Verification**.\n4. Enter the 6-digit confirmation code sent to your new inbox.',
    ],
    suggestedQuestions: [
      'How to update registered phone number?',
      'How to manage saved delivery addresses?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Update Email in Profile →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  'account.kyc_pan': {
    id: 'kb_kyc_pan',
    intentId: 'account.kyc_pan',
    category: 'account',
    title: 'PAN Card Verification & KYC Compliance',
    shortTitle: 'KYC & PAN Verification',
    responses: [
      'Why is PAN verification needed on Cikka?\n\n• **Regulatory Compliance**: As an RBI-regulated fintech ecosystem, financial platforms are mandated under Prevention of Money Laundering (PMLA) norms to verify identity for high-value credit card bill payments and wallet withdrawals.\n• **Higher Limits**: Completing your PAN verification unlocks unlimited monthly bill payments and instantaneous bank withdrawals for your cashback balance.\n• **100% Secure**: Your PAN data is encrypted and validated directly against the NSDL / Income Tax database. It is never shared or misused.',
    ],
    suggestedQuestions: [
      'Is my personal and financial data safe?',
      'What are my pending bills?',
      'How to withdraw wallet cashback to my bank?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'profile',
      label: 'Complete KYC →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  'account.addresses': {
    id: 'kb_addresses',
    intentId: 'account.addresses',
    category: 'account',
    title: 'Managing Saved Delivery Addresses',
    shortTitle: 'Saved Addresses',
    responses: [
      'You can easily add, edit, or remove delivery addresses for Cikka Mall orders:\n\n1. Go to **Profile** > **Saved Addresses**.\n2. Tap **+ Add New Address**.\n3. Enter your House/Flat number, Street, Landmark, Pincode, City, and State.\n4. Tag it as **Home** or **Work** and set as default if desired.',
    ],
    suggestedQuestions: [
      'Where is my order?',
      'Can I change delivery address for an active order?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'addresses',
      label: 'Manage Addresses →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  'account.delete_account': {
    id: 'kb_delete_account',
    intentId: 'account.delete_account',
    category: 'account',
    title: 'Account Deactivation & Deletion',
    shortTitle: 'Delete Account',
    responses: [
      'If you wish to close or delete your Cikka account:\n\n1. Please ensure all your pending credit card payments are settled and your wallet cashback balance is withdrawn to your bank.\n2. Go to **Profile** > **Security Settings** > **Delete Account** (or tap below to contact Support).\n3. Our compliance team will process your request within 48 hours in accordance with RBI financial data retention rules, permanently removing your app profile.',
    ],
    suggestedQuestions: [
      'How do I speak with a human support agent?',
      'How to withdraw my remaining wallet balance?',
      'What are my pending bills?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Contact Support to Deactivate →',
    },
    metadata: { verified: true, module: 'Account' },
  },

  // ── 7. SELLER PORTAL ──
  'seller.onboarding': {
    id: 'kb_seller_onboarding',
    intentId: 'seller.onboarding',
    category: 'seller',
    title: 'Selling on Cikka Mall & Merchant Onboarding',
    shortTitle: 'Seller Onboarding',
    responses: [
      'Join India’s fastest-growing curated lifestyle marketplace:\n\n• **Requirements**: A valid Indian GSTIN, active business bank account, and high-quality product catalog.\n• **Application**: Visit our partner portal at `cikka.club/seller` or contact our Merchant Onboarding team.\n• **Benefits**: Direct access to credit card power users, zero listing fees, automated BlueDart/Delhivery courier integration, and weekly merchant payouts.',
    ],
    suggestedQuestions: [
      'What are the product approval guidelines for sellers?',
      'How do I speak with a human support agent?',
      'What is Cikka Mall?',
    ],
    metadata: { verified: true, module: 'Seller' },
  },

  'seller.product_approval': {
    id: 'kb_seller_approval',
    intentId: 'seller.product_approval',
    category: 'seller',
    title: 'Product Catalog Approval Guidelines for Sellers',
    shortTitle: 'Product Approval',
    responses: [
      'To ensure an elite shopping experience on Cikka Mall, all merchant product listings undergo quality review:\n\n• **Review Time**: Usually 24 to 48 business hours.\n• **Standards**: Clean white-background product photography, accurate MRP and sale pricing, detailed material/spec descriptions, and genuine manufacturer warranty.\n• Counterfeit, refurbished, or unauthorized replicas are strictly prohibited.',
    ],
    suggestedQuestions: [
      'How to sell on Cikka Mall?',
      'How do I speak with a human support agent?',
      'What is Cikka Mall?',
    ],
    metadata: { verified: true, module: 'Seller' },
  },

  // ── 8. SUPPORT & HUMAN CONCIERGE ──
  'support.human_agent': {
    id: 'kb_human_agent',
    intentId: 'support.human_agent',
    category: 'support',
    title: 'Connecting to 24/7 Human Support Concierge',
    shortTitle: 'Human Support Agent',
    responses: [
      'Our dedicated 24/7 Priority Support Concierge is always here to take care of you:\n\n• **Instant Support Ticket**: Tap **Open Support Desk** below to select your issue topic and submit a ticket with screenshots.\n• **Fast Resolution**: Human support specialists review and respond to financial and order tickets in under 2 hours.\n• **24/7 Live Assistance**: For critical payment discrepancies, our priority desk operates round the clock.',
    ],
    suggestedQuestions: [
      'What if my payment is deducted but bill shows pending?',
      'Where is my order?',
      'How to report a duplicate transaction debit?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Open Support Desk →',
    },
    metadata: { verified: true, module: 'Support' },
  },

  'support.escalate_urgency': {
    id: 'kb_escalate_urgency',
    intentId: 'support.escalate_urgency',
    category: 'support',
    title: 'Urgent Issue Priority Escalation',
    shortTitle: 'Urgent Priority Help',
    responses: [
      'I completely understand that this is urgent and requires immediate attention. I am flagging your case for **Priority Escalation** with our senior concierge team:\n\n• Please tap **Raise Urgent Priority Ticket** below.\n• Include your transaction UTR or order ID.\n• A senior resolution manager will personally inspect your banking/courier logs and resolve this for you with top priority.',
    ],
    suggestedQuestions: [
      'How do I speak with a human support agent?',
      'What if my payment is deducted but bill shows pending?',
      'Where is my order?',
    ],
    actionHook: {
      type: 'navigate',
      screen: 'help-support',
      label: 'Raise Urgent Priority Ticket →',
    },
    metadata: { verified: true, module: 'Support' },
  },

  // ── 9. FINTECH LITERACY ──
  'fintech.what_is_bbps': {
    id: 'kb_bbps_explanation',
    intentId: 'fintech.what_is_bbps',
    category: 'fintech_literacy',
    title: 'What is BBPS (Bharat Bill Payment System)?',
    shortTitle: 'What is BBPS',
    responses: [
      '**Bharat Bill Payment System (BBPS)** is India’s official, centralized bill payment infrastructure conceptualized by the Reserve Bank of India (RBI) and operated by NPCI (National Payments Corporation of India):\n\n• **Instant Interoperability**: Connects all Indian banks, credit card issuers, and utility boards into one unified network.\n• **Consumer Protection**: Mandates that every transaction produces an indisputable 12-digit UTR reference recognized by every bank in India.\n• **Guaranteed SLA**: Enforces strict RBI resolution timelines for banking auto-reversals.',
    ],
    suggestedQuestions: [
      'How long does a credit card bill payment take to settle?',
      'What payment methods can I use to pay card dues?',
      'What if my payment is deducted but bill shows pending?',
    ],
    metadata: { verified: true, module: 'Fintech' },
  },

  'fintech.what_is_upi': {
    id: 'kb_upi_explanation',
    intentId: 'fintech.what_is_upi',
    category: 'fintech_literacy',
    title: 'What is UPI (Unified Payments Interface)?',
    shortTitle: 'What is UPI',
    responses: [
      '**Unified Payments Interface (UPI)** is NPCI’s real-time payment system that enables instantaneous transfer of funds between two bank accounts via mobile devices:\n\n• Built on high-speed IMPS rails.\n• Eliminates the need to enter bank account numbers or IFSC codes.\n• Secures every transaction with your personal MPIN / UPI PIN.',
    ],
    suggestedQuestions: [
      'What payment methods can I use to pay card dues?',
      'How long does a credit card bill payment take to settle?',
      'Is there any convenience fee for bill payment?',
    ],
    metadata: { verified: true, module: 'Fintech' },
  },
};
