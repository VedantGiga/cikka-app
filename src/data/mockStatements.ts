export interface MockStatementEntry {
  id: string;
  kind: 'bill' | 'order';
  title: string;
  subtitle: string;
  amount: number;
  amountDisplay: string;
  dateLabel: string;
  timestamp: number;
  reference: string;
  statusLabel: string;
  isFailed?: boolean;
}

export const MOCK_STATEMENT_ENTRIES: MockStatementEntry[] = [
  {
    id: 'mock_bill_1',
    kind: 'bill',
    title: 'HDFC Credit Card Bill',
    subtitle: 'CREDIT CARD',
    amount: 4250,
    amountDisplay: '₹4,250',
    dateLabel: '08 Dec 2026',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
    reference: 'BBPS2026120842501',
    statusLabel: 'Settled',
  },
  {
    id: 'mock_order_1',
    kind: 'order',
    title: 'boAt Airdopes 141 ANC',
    subtitle: 'Cikka Commerce',
    amount: 1899,
    amountDisplay: '₹1,899',
    dateLabel: '06 Dec 2026',
    timestamp: Date.now() - 1000 * 60 * 60 * 48,
    reference: 'ORD-CIKKA-98241',
    statusLabel: 'Confirmed',
  },
];

export const MOCK_MONTHLY_STATEMENTS: any[] = [
  {
    monthKey: '2026-12',
    monthTitle: 'December 2026',
    shortMonthName: 'Dec 2026',
    payCount: 1,
    mallCount: 1,
    payTotal: 4250,
    mallTotal: 1899,
    entries: [
      {
        kind: 'pay',
        id: 'pay_mock_1',
        timestamp: Date.now() - 1000 * 60 * 60 * 3,
        dateLabel: '08 Dec 2026, 05:30 PM',
        amountNum: 4250,
        payItem: {
          id: 'mock_pay_1',
          billerName: 'HDFC Credit Card',
          category: 'CREDIT_CARD',
          amountPaid: 4250,
          billAmount: 4250,
          status: 'SUCCESS',
          paidOn: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
          bbpsTxnId: 'BBPS2026120842501',
        },
      },
      {
        kind: 'mall',
        id: 'mall_mock_1',
        timestamp: Date.now() - 1000 * 60 * 60 * 24,
        dateLabel: '07 Dec 2026, 02:15 PM',
        amountNum: 1899,
        orderItem: {
          id: 'ORD-CIKKA-98241',
          title: 'boAt Airdopes 141 ANC',
          brand: 'boAt',
          image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&q=80',
          totalAmount: 1899,
          price: '₹1,899',
          statusText: 'Confirmed',
          date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        },
      },
    ],
  },
  {
    monthKey: '2026-11',
    monthTitle: 'November 2026',
    shortMonthName: 'Nov 2026',
    payCount: 1,
    mallCount: 0,
    payTotal: 1450,
    mallTotal: 0,
    entries: [
      {
        kind: 'pay',
        id: 'pay_mock_2',
        timestamp: Date.now() - 1000 * 60 * 60 * 24 * 15,
        dateLabel: '23 Nov 2026, 11:20 AM',
        amountNum: 1450,
        payItem: {
          id: 'mock_pay_2',
          billerName: 'Adani Electricity',
          category: 'ELECTRICITY',
          amountPaid: 1450,
          billAmount: 1450,
          status: 'SUCCESS',
          paidOn: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
          bbpsTxnId: 'BBPS2026112314502',
        },
      },
    ],
  },
];
