export interface AddressReturnState {
  reopenAddressesDrawer?: boolean;
  toastMessage?: string;
}

let pendingReturnState: AddressReturnState | null = null;
const listeners = new Set<(state: AddressReturnState) => void>();

export const setPendingAddressReturn = (state: AddressReturnState) => {
  pendingReturnState = { ...(pendingReturnState || {}), ...state };
};

export const notifyAddressReturn = (state: AddressReturnState) => {
  pendingReturnState = { ...(pendingReturnState || {}), ...state };
  listeners.forEach((listener) => {
    try {
      listener(pendingReturnState!);
    } catch {
      // Ignore listener errors so navigation back still completes
    }
  });
};

export const consumePendingAddressReturn = (): AddressReturnState | null => {
  const value = pendingReturnState;
  pendingReturnState = null;
  return value;
};

export const clearPendingAddressReturn = () => {
  pendingReturnState = null;
};

export const subscribeAddressReturn = (
  listener: (state: AddressReturnState) => void
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

