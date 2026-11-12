import { parseCikkaDeepLink, savePendingInviteCode } from '../utils/deepLinks';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    const normalizedInput = path.startsWith('/') ? `https://cikka.club${path}` : path;
    const parsed = parseCikkaDeepLink(normalizedInput);
    if (!parsed) {
      return path;
    }

    if (parsed.inviteCode) {
      savePendingInviteCode(parsed.inviteCode).catch(() => {});
    }

    // On cold start, route through index.tsx so splash, auth, and security lock run first;
    // RootSecurityWrapper will replay the initial URL via Linking.getInitialURL() once ready.
    if (initial) {
      return '/';
    }

    const search = new URLSearchParams(parsed.params).toString();
    return search ? `${parsed.pathname}?${search}` : parsed.pathname;
  } catch {
    return path;
  }
}

