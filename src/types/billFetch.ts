/** Bill data returned by a Setu fetch (used by the add-card flows). */
export interface FetchedBillData {
  billAmount: string;
  dueDate?: string;
  minDue?: string;
  customerName?: string;
  billNumber?: string;
  billDate?: string;
}
