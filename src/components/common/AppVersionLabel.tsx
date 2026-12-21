import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { getAppVersionLabel } from '@/utils/appVersion';

/** Small, selectable "Cikka v1.0.0 (12)" line. Selectable so users can copy it into a support ticket. */
export default function AppVersionLabel({ style }: { style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.text, style]} selectable accessibilityLabel={getAppVersionLabel()}>
      {getAppVersionLabel()}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 12, color: '#94A3B8', textAlign: 'center', marginTop: 16, marginBottom: 8 },
});
