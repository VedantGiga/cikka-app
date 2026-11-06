/**
 * Tiny pub/sub so screens showing bill-pay history can refresh after the Setu
 * BillPay webview closes (a payment or complaint may have happened there).
 */
type Listener = () => void;

const listeners = new Set<Listener>();

export const subscribeBillpayClosed = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const notifyBillpayClosed = () => {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // a failing listener must not break closing the webview
    }
  });
};
