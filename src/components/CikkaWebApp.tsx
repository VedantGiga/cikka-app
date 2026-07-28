import React from 'react';
import { Platform } from 'react-native';
import CikkaWebAppWeb from './CikkaWebApp.web';
import CikkaWebAppNative from './CikkaWebApp.native';

export default function CikkaWebApp() {
  if (Platform.OS === 'web') {
    return <CikkaWebAppWeb />;
  }
  return <CikkaWebAppNative />;
}
