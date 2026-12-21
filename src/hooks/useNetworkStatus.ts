import { useCallback, useEffect, useState } from 'react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

const isOnlineState = (s: NetInfoState | null): boolean =>
  // Unknown (null) counts as online so we never show a false "offline" banner at startup.
  !s || (s.isConnected !== false && s.isInternetReachable !== false);

/**
 * Live connectivity status. `refresh()` re-checks right now (used by the banner's Retry button).
 */
export function useNetworkStatus() {
  const [state, setState] = useState<NetInfoState | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(setState);
    NetInfo.fetch().then(setState).catch(() => {});
    return unsubscribe;
  }, []);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      setState(await NetInfo.refresh());
    } catch {
      // keep the previous state
    } finally {
      setChecking(false);
    }
  }, []);

  return { isOnline: isOnlineState(state), checking, refresh };
}
