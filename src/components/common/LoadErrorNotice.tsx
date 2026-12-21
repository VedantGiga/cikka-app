import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  message?: string;
  onRetry?: () => void;
  /** 'light' = text for light backgrounds. */
  tone?: 'dark' | 'light';
}

/** Inline "couldn't load" notice with a retry button (dark theme, 44pt tap target). */
export default function LoadErrorNotice({ message = "Couldn't load this right now. Check your connection and try again.", onRetry, tone = 'dark' }: Props) {
  return (
    <View style={styles.wrap} accessibilityRole="alert">
      <Text style={[styles.text, tone === 'light' && { color: '#475569' }]} maxFontSizeMultiplier={1.4}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.btn} onPress={onRetry} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Try again">
          <Text style={styles.btnText} maxFontSizeMultiplier={1.4}>Try again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 24 },
  text: { color: '#CBD5E1', fontSize: 14, textAlign: 'center', lineHeight: 20 },
  btn: { marginTop: 14, minHeight: 44, minWidth: 120, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
