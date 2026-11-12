import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { navigateToMainTab } from '../../utils/mainNavigation';

export default function StatementsRoute() {
  const router = useRouter();

  useEffect(() => {
    navigateToMainTab(router, 'profile', { openDrawer: 'statements' });
  }, [router]);

  return null;
}
