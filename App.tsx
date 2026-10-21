import React from 'react';
import { registerRootComponent } from 'expo';
import { ExpoRoot } from 'expo-router';

// Fallback entry point when Expo resolves ../../App from node_modules/expo/AppEntry.js
export function App() {
  // @ts-ignore
  const ctx = require.context('./src/app');
  return <ExpoRoot context={ctx} />;
}

registerRootComponent(App);

export default App;
