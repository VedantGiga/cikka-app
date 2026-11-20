export const MAIN_TABS = ['home', 'pay', 'mall', 'rewards', 'profile'] as const;
export type MainTabName = (typeof MAIN_TABS)[number];

export const isMainTab = (value: unknown): value is MainTabName =>
  typeof value === 'string' &&
  (MAIN_TABS as readonly string[]).includes(value.toLowerCase());

export const normalizeMainTab = (value: unknown): MainTabName | null => {
  if (typeof value !== 'string') return null;
  const lower = value.toLowerCase();
  if (lower === 'cikka-mall' || lower === 'cikkamall' || lower === 'mall') return 'mall';
  return (MAIN_TABS as readonly string[]).includes(lower) ? (lower as MainTabName) : null;
};

type TabChangeListener = (tab: MainTabName, data?: any) => void;

let _lastActiveTab: MainTabName = 'home';
let _tabsLayoutMountCount = 0;
const _pendingTabData: Partial<Record<MainTabName, any>> = {};
const _listeners = new Set<TabChangeListener>();

export const registerTabsLayoutMounted = (mounted: boolean) => {
  if (mounted) {
    _tabsLayoutMountCount += 1;
  } else {
    _tabsLayoutMountCount = Math.max(0, _tabsLayoutMountCount - 1);
  }
};

export const isTabsLayoutMounted = () => _tabsLayoutMountCount > 0;

export const setPendingTabData = (tab: MainTabName, data?: any) => {
  if (data && typeof data === 'object' && Object.keys(data).length > 0) {
    _pendingTabData[tab] = data;
  } else {
    delete _pendingTabData[tab];
  }
};

export const consumePendingTabData = (tab: MainTabName): any => {
  const value = _pendingTabData[tab];
  delete _pendingTabData[tab];
  return value;
};

export const getGlobalLastActiveTab = (): MainTabName => _lastActiveTab;

export const setGlobalLastActiveTab = (tab: string, data?: any) => {
  const normalized = normalizeMainTab(tab);
  if (!normalized) return;
  _lastActiveTab = normalized;
  if (data !== undefined) {
    setPendingTabData(normalized, data);
  }
  _listeners.forEach((listener) => {
    try {
      listener(normalized, data);
    } catch (e) {
      console.warn('[activeTabState] Error in listener:', e);
    }
  });
};

let _isWelcomeEntrance = false;

export const setWelcomeEntrance = (value: boolean) => {
  _isWelcomeEntrance = value;
};

export const consumeWelcomeEntrance = (): boolean => {
  const current = _isWelcomeEntrance;
  _isWelcomeEntrance = false;
  return current;
};

export const subscribeGlobalActiveTab = (listener: TabChangeListener) => {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
};
