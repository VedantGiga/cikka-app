import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { WalletMode } from './WalletHeroBanner';

export interface QuickPillItem {
  value: number;
  label: string;
  isMax: boolean;
  disabled: boolean;
}

export interface WalletQuickPillsProps {
  mode: WalletMode;
  pills: QuickPillItem[];
  onSelectAmount: (amount: number) => void;
}

export const WalletQuickPills = React.memo(function WalletQuickPills({
  mode,
  pills,
  onSelectAmount,
}: WalletQuickPillsProps) {
  const accent = mode === 'cashback' ? '#0f8a5f' : '#4e50e3';

  return (
    <View style={styles.wrap}>
      <Text style={styles.quickLabel}>Quick withdraw</Text>
      <View style={styles.row}>
        {pills.map((pill, idx) => (
          <Pressable
            key={`${idx}-${pill.label}`}
            disabled={pill.disabled}
            onPress={() => onSelectAmount(pill.value)}
            style={({ pressed }) => [
              styles.pill,
              pill.disabled && styles.pillDisabled,
              pressed && !pill.disabled && styles.pillPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={pill.isMax ? 'Withdraw maximum' : `Withdraw ${pill.label}`}
          >
            <View
              style={[
                styles.plusBadge,
                { backgroundColor: pill.isMax ? accent : '#16161d' },
              ]}
            >
              <Text style={styles.plusText}>+</Text>
            </View>
            <Text style={styles.pillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {pill.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 26,
  },
  quickLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: '#80818d',
    paddingHorizontal: 22,
    marginBottom: 11,
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 9,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ececf0',
    borderRadius: 14,
    paddingHorizontal: 6,
    shadowColor: '#101018',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  pillDisabled: {
    opacity: 0.45,
  },
  pillPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.88,
  },
  plusBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: {
    fontFamily: 'Inter_600SemiBold',
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 15,
    includeFontPadding: false,
  },
  pillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    fontWeight: '600',
    color: '#16161d',
    fontVariant: ['tabular-nums'],
  },
});

