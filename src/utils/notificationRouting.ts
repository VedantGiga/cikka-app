export interface ResolvedNotificationTarget {
  screen: string;
  params?: Record<string, any>;
  actionLabel: string;
}

export interface RoutableNotificationLike {
  category?: string;
  title?: string;
  desc?: string;
  body?: string;
  actionScreen?: string;
  actionParams?: Record<string, any>;
  actionText?: string;
  metadata?: Record<string, any>;
}

/**
 * Resolves a notification item into a concrete route target + focus parameters.
 */
export function resolveNotificationTarget(
  item: RoutableNotificationLike,
): ResolvedNotificationTarget {
  const meta = (item.metadata && typeof item.metadata === 'object' ? item.metadata : {}) as Record<string, any>;
  const metaParams =
    meta.params && typeof meta.params === 'object' ? meta.params : undefined;

  // 1. Authoritative server metadata screen + params
  if (typeof meta.screen === 'string' && meta.screen.trim().length > 0) {
    const mergedParams = {
      ...(metaParams || {}),
      ...(meta.orderId && !metaParams?.highlightOrderId ? { highlightOrderId: String(meta.orderId) } : {}),
      ...(meta.voucherId && !metaParams?.voucherId ? { voucherId: String(meta.voucherId) } : {}),
      ...(meta.bbpsTxnId && !metaParams?.highlightTxId ? { highlightTxId: String(meta.bbpsTxnId) } : {}),
      ...(meta.productId && !metaParams?.id ? { id: String(meta.productId) } : {}),
    };
    return {
      screen: meta.screen.trim(),
      params: Object.keys(mergedParams).length > 0 ? mergedParams : undefined,
      actionLabel:
        typeof meta.actionLabel === 'string' && meta.actionLabel.trim()
          ? meta.actionLabel.trim()
          : inferActionLabel(meta.screen.trim(), item),
    };
  }

  // 2. Explicit client actionScreen / actionParams
  if (item.actionScreen) {
    return {
      screen: item.actionScreen,
      params: item.actionParams || metaParams,
      actionLabel: item.actionText || inferActionLabel(item.actionScreen, item),
    };
  }

  // 3. Fallback inference from transaction type, category, and keywords
  const txType = String(meta.txType || '').toUpperCase();
  const cat = String(item.category || '').toLowerCase();
  const text = `${item.title || ''} ${item.desc || item.body || ''}`.toLowerCase();

  if (
    txType === 'REDEEM_COUPON' ||
    meta.voucherId ||
    text.includes('coupon') ||
    text.includes('voucher')
  ) {
    return {
      screen: 'my-coupons',
      params: {
        tab: 'active',
        ...(meta.voucherId ? { voucherId: String(meta.voucherId) } : {}),
        ...(meta.brandTitle ? { brandTitle: String(meta.brandTitle) } : {}),
      },
      actionLabel: 'View Coupon',
    };
  }

  if (
    meta.orderId ||
    txType === 'EARN_ORDER' ||
    text.includes('dispatched') ||
    text.includes('packed') ||
    text.includes('shipped') ||
    text.includes('order #')
  ) {
    return {
      screen: 'orders',
      params: meta.orderId ? { highlightOrderId: String(meta.orderId) } : undefined,
      actionLabel: 'Track Order',
    };
  }

  if (cat === 'bills' || txType.includes('BBPS') || text.includes('bbps') || text.includes('bill')) {
    const isDueReminder =
      txType === 'BILL_DUE' ||
      meta.dueDate != null ||
      /\b(due|upcoming|reminder|overdue)\b/.test(text);
    const isFailed = String(meta.status || '').toUpperCase() === 'FAILED' || text.includes('failed');
    if (isDueReminder && !isFailed && !txType.includes('BBPS')) {
      return {
        screen: 'pay',
        actionLabel: 'Pay Bill Now',
      };
    }
    return {
      screen: 'payment-history',
      params: {
        initialFilter: isFailed ? 'failed' : 'utilities',
        ...(meta.bbpsTxnId ? { highlightTxId: String(meta.bbpsTxnId) } : {}),
      },
      actionLabel: isFailed ? 'Inspect Payment' : 'View Receipt',
    };
  }

  if (cat === 'security' || text.includes('device lock') || text.includes('pin') || text.includes('session')) {
    return {
      screen: 'security-settings',
      actionLabel: 'Security Settings',
    };
  }

  if (meta.source === 'APP_RATING_PROMPT' || text.includes('rate cikka')) {
    return {
      screen: 'profile',
      params: { openDrawer: 'rateCikka' },
      actionLabel: 'Rate & Earn 150 CI',
    };
  }

  const isCashback =
    txType.includes('CASHBACK') ||
    (typeof meta.cashPaiseDelta === 'number' && meta.cashPaiseDelta !== 0) ||
    text.includes('cashback');

  return {
    screen: 'wallet',
    params: { tab: isCashback ? 'cashback' : 'points' },
    actionLabel: 'Open Wallet',
  };
}

function inferActionLabel(screen: string, item: RoutableNotificationLike): string {
  if (item.actionText) return item.actionText;
  switch (screen) {
    case 'pay':
      return 'Pay Bill Now';
    case 'wallet':
      return 'Open Wallet';
    case 'orders':
      return 'Track Order';
    case 'my-coupons':
      return 'View Coupon';
    case 'payment-history':
      return 'View Receipt';
    case 'mall-product':
    case 'reward-product':
      return 'View Product';
    case 'security-settings':
      return 'Review Security';
    case 'statements':
      return 'View Statement';
    case 'profile':
      return 'Open Profile';
    default:
      return 'Open';
  }
}
