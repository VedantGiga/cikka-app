let _lastActiveTab = 'home';

export const getGlobalLastActiveTab = () => _lastActiveTab;

export const setGlobalLastActiveTab = (tab: string) => {
  _lastActiveTab = tab;
};
