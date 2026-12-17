import { parseCikkaDeepLink } from '../utils/deepLinks';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    const normalizedInput = path.startsWith('/') ? `https://cikka.club${path}` : path;
    const parsed = parseCikkaDeepLink(normalizedInput);
    if (!parsed) {
      return path;
    }

    // Referral invites (cold or warm start) → invite-gate decides by login state:
    // logged out → sign-up with the code saved; logged in → "offer not applicable" (code not saved).
    if (parsed.inviteCode) {
      return `/invite-gate?code=${encodeURIComponent(parsed.inviteCode)}`;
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

