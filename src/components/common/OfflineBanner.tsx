import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

/**
 * "No internet" bar shown at the top of every screen while the device is offline, with a Retry
 * button that re-checks the connection. It takes real layout space (it is not an overlay), so it
 * never covers a screen's header, and it disappears by itself as soon as the connection is back.
 */
export default function OfflineBanner() {
  const { isOnline, checking, refresh } = useNetworkStatus();
  const insets = useSafeAreaInsets();

  if (isOnline) return null;

  return (
    <View
      style={[styles.bar, { paddingTop: insets.top + 8 }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.text} numberOfLines={2}>
        No internet connection. Some features may not work.
      </Text>
      <Pressable
        onPress={refresh}
        disabled={checking}
        hitSlop={8}
        style={({ pressed }) => [styles.retry, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel="Retry connection"
      >
        {checking ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.retryText}>Retry</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: '#B91C1C',
    zIndex: 1000,
  },
  text: { flex: 1, color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  retry: {
    minWidth: 64,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
  },
  retryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
