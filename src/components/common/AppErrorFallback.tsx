import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface Props {
  error?: Error | null;
  onRetry: () => void;
}

/**
 * Last-resort screen shown by the root ErrorBoundary when a screen throws while rendering.
 * Deliberately self-contained: no contexts, no navigation, no network, so it can render even
 * when the providers above it are what failed.
 */
export default function AppErrorFallback({ error, onRetry }: Props) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.badge}>
        <Text style={styles.badgeText}>!</Text>
      </View>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.body}>
        Cikka ran into an unexpected problem. Your money and rewards are safe. Please try again.
      </Text>

      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        accessibilityRole="button"
        accessibilityLabel="Tap to retry"
      >
        <Text style={styles.buttonText}>Tap to retry</Text>
      </Pressable>

      {__DEV__ && error ? (
        <ScrollView style={styles.devBox} contentContainerStyle={{ padding: 12 }}>
          <Text style={styles.devText} selectable>
            {String(error?.message || error)}
            {error?.stack ? `\n\n${error.stack}` : ''}
          </Text>
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(168,85,247,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  badgeText: { color: '#C084FC', fontSize: 32, fontWeight: '800' },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  body: {
    color: '#A1A1AA',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 360,
  },
  button: {
    marginTop: 28,
    minWidth: 200,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  devBox: {
    marginTop: 24,
    maxHeight: 220,
    alignSelf: 'stretch',
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  devText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
});
