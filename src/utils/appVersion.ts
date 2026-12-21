import * as Application from 'expo-application';
import Constants from 'expo-constants';

/** "1.0.0" (marketing version of the installed binary; falls back to app.json in dev). */
export const getAppVersion = (): string =>
  Application.nativeApplicationVersion || Constants.expoConfig?.version || '';

/** iOS build number / Android versionCode, e.g. "12". Empty when unavailable (dev / web). */
export const getAppBuild = (): string => Application.nativeBuildVersion || '';

/** "Cikka v1.0.0 (12)". Shown in Profile and Help so support and reviewers can tell which build a report is from. */
export const getAppVersionLabel = (): string => {
  const v = getAppVersion();
  const b = getAppBuild();
  if (!v) return 'Cikka';
  return `Cikka v${v}${b ? ` (${b})` : ''}`;
};
