import { apiRequest } from './client';

export interface CustomerParamDefinition {
  paramId: string;
  paramName: string;
  dataType: 'NUMERIC' | 'ALPHANUMERIC' | 'TEXT';
  isMandatory: boolean;
  minLength?: number;
  maxLength?: number;
  regex?: string;
  hint?: string;
}

export interface BbpsBiller {
  id: string;
  billerId: string;
  billerName: string;
  category: string;
  description?: string | null;
  logoUrl?: string | null;
  coverageArea?: string | null;
  customerParams: CustomerParamDefinition[];
  paymentInstruments: string[];
  fetchRequirement: string;
  supportBillValidation: string;
  isActive: boolean;
}

export interface CustomerValidationResult {
  isValid: boolean;
  billerId: string;
  customerName?: string;
  accountReference?: string;
  validationStatus: string;
  message?: string;
}

export interface BbpsBillItem {
  name: string;
  amount: number;
  description?: string;
}

export interface BbpsBillDetails {
  platformBillId: string;
  billerBillId?: string | null;
  billerId: string;
  billerName: string;
  customerName?: string | null;
  customerReference?: string | null;
  amount: number;
  currency: string;
  dueDate?: string | null;
  billDate?: string | null;
  taxes?: number | null;
  discounts?: number | null;
  fees?: number | null;
  items?: BbpsBillItem[];
  status: string;
}

export interface BbpsPaymentResponse {
  isDuplicate: boolean;
  internalTxnId: string;
  refID: string;
  platformBillId: string;
  billerId: string;
  billerName: string;
  amount: number;
  paymentMode: string;
  status: string;
  bbpsRefNo?: string | null;
  receiptNumber?: string | null;
  receiptDate?: string | null;
  rewards?: {
    cashbackEarned: number;
    ciPointsEarned: number;
  };
}

export interface BbpsTransactionSummary {
  id: string;
  internalTxnId: string;
  refID: string;
  platformBillId?: string | null;
  billerId: string;
  billerName: string;
  category: string;
  amount: number;
  paymentInstrument?: string | null;
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'RECONCILIATION_REQUIRED';
  bbpsRefNo?: string | null;
  receiptNumber?: string | null;
  receiptDate?: string | null;
  createdAt: string;
}

export interface BbpsReceipt {
  receiptNumber: string;
  receiptDate: string;
  internalTxnId: string;
  refID: string;
  bbpsRefNo: string;
  billerId: string;
  billerName: string;
  category: string;
  logoUrl?: string | null;
  amount: number;
  paymentMode: string;
  status: string;
  customerParams: Record<string, any>;
  customerName?: string;
  taxes?: number;
  fees?: number;
  notes?: string;
}

/**
 * Fetch billers with category filter and search
 */
export async function getBbpsBillers(category?: string, search?: string): Promise<BbpsBiller[]> {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (search) params.append('search', search);

  const qs = params.toString();
  const endpoint = `/cikka-pay/billers${qs ? `?${qs}` : ''}`;
  const response = await apiRequest<{ success: boolean; billers: BbpsBiller[] }>(endpoint);
  return response.billers || [];
}

/**
 * Fetch single biller definition
 */
export async function getBbpsBillerDetails(billerId: string): Promise<BbpsBiller | null> {
  const response = await apiRequest<{ success: boolean; biller: BbpsBiller }>(`/cikka-pay/billers/${encodeURIComponent(billerId)}`);
  return response.biller || null;
}

/**
 * Validate customer parameters against biller rules
 */
export async function validateBbpsCustomer(
  billerId: string,
  customerParams: Record<string, string>
): Promise<CustomerValidationResult> {
  const response = await apiRequest<{ success: boolean; validation: CustomerValidationResult }>('/cikka-pay/validate', {
    method: 'POST',
    body: JSON.stringify({ billerId, customerParams }),
  });
  return response.validation;
}

/**
 * Fetch outstanding bills for customer
 */
export async function fetchBbpsBill(
  billerId: string,
  customerParams: Record<string, string>
): Promise<BbpsBillDetails> {
  const response = await apiRequest<{ success: boolean; bill: BbpsBillDetails }>('/cikka-pay/fetch-bill', {
    method: 'POST',
    body: JSON.stringify({ billerId, customerParams }),
  });
  return response.bill;
}

/**
 * Execute bill payment fulfilment
 */
export async function payBbpsBill(payload: {
  platformBillId: string;
  amount: number;
  paymentMode?: string;
  billerId?: string;
  customerParams?: Record<string, string>;
  idempotencyKey?: string;
}): Promise<BbpsPaymentResponse> {
  const response = await apiRequest<{ success: boolean; transaction: BbpsPaymentResponse }>('/cikka-pay/pay', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.transaction;
}

/**
 * Fetch transaction history
 */
export async function getBbpsTransactions(params?: {
  page?: number;
  limit?: number;
  category?: string;
  status?: string;
}): Promise<{ transactions: BbpsTransactionSummary[]; pagination: any }> {
  const query = new URLSearchParams();
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  if (params?.category) query.append('category', params.category);
  if (params?.status) query.append('status', params.status);

  const qs = query.toString();
  const endpoint = `/cikka-pay/transactions${qs ? `?${qs}` : ''}`;
  const response = await apiRequest<{ success: boolean; transactions: BbpsTransactionSummary[]; pagination: any }>(endpoint);
  return {
    transactions: response.transactions || [],
    pagination: response.pagination,
  };
}

/**
 * Retrieve transaction receipt
 */
export async function getBbpsReceipt(transactionId: string): Promise<BbpsReceipt | null> {
  const response = await apiRequest<{ success: boolean; receipt: BbpsReceipt }>(
    `/cikka-pay/transactions/${encodeURIComponent(transactionId)}/receipt`
  );
  return response.receipt || null;
}
