type TabChangeListener = (tab: string) => void;

let _lastActiveTab = 'home';
const _listeners = new Set<TabChangeListener>();

export const getGlobalLastActiveTab = () => _lastActiveTab;

export const setGlobalLastActiveTab = (tab: string) => {
  if (!tab || typeof tab !== 'string') return;
  const normalized = tab.toLowerCase();
  _lastActiveTab = normalized;
  _listeners.forEach((listener) => {
    try {
      listener(normalized);
    } catch (e) {
      console.warn('[activeTabState] Error in listener:', e);
    }
  });
};

export const subscribeGlobalActiveTab = (listener: TabChangeListener) => {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
};
