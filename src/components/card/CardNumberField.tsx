/**
 * 16-digit card number input shared by the onboarding, Cikka Pay and Home add-card screens.
 * The full number stays in the parent's state only — never sent, stored or logged.
 */
import { BankItem } from '@/components/home/BankPickerModal';
import {
  CardNetwork,
  cardLengthFor,
  detectBank,
  detectNetwork,
  digitsOnly,
  formatCardNumber,
  isCompleteCardNumber,
} from '@/utils/cardBin';
import React, { forwardRef, startTransition, useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';

export type CardNumberInfo = {
  digits: string;
  last4: string;
  network: CardNetwork | null;
  bank: BankItem | null;
  complete: boolean;
  /** Problem to show under the field, if any. */
  error: string | null;
};

export function getCardNumberInfo(value: string): CardNumberInfo {
  const digits = digitsOnly(value);
  const network = detectNetwork(digits);
  const bank = detectBank(digits);
  const fullLength = digits.length === cardLengthFor(network);
  const complete = isCompleteCardNumber(digits);
  let error: string | null = null;
  if (fullLength && !complete) error = 'Check the card number — it doesn’t look right';
  return { digits, last4: digits.slice(-4), network, bank, complete, error };
}

/** Small network mark for the card preview. */
export function CardNetworkMark({ network, size = 1, color = '#FFFFFF' }: { network: CardNetwork | null; size?: number; color?: string }) {
  if (!network) return null;
  if (network === 'MASTERCARD') {
    return (
      <Svg width={30 * size} height={19 * size} viewBox="0 0 32 20">
        <Circle cx="10" cy="10" r="10" fill="#EB001B" />
        <Circle cx="22" cy="10" r="10" fill="#F79E1B" fillOpacity={0.88} />
      </Svg>
    );
  }
  if (network === 'AMEX') {
    return (
      <Svg width={40 * size} height={18 * size} viewBox="0 0 40 18">
        <Rect width="40" height="18" rx="3" fill="#2E77BC" />
        <SvgText x="20" y="13" fontSize="10" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">AMEX</SvgText>
      </Svg>
    );
  }
  return (
    <Text style={[styles.networkText, { color }, network === 'VISA' && styles.visaText, { fontSize: (network === 'VISA' ? 18 : 13) * size }]}>
      {network === 'VISA' ? 'VISA' : 'RuPay'}
    </Text>
  );
}

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeValue: (digits: string) => void;
  focused?: boolean;
  label?: string;
  /** Light theme for white sheets (Cikka Pay / Home). */
  light?: boolean;
};

export const CardNumberField = forwardRef<TextInput, Props>(function CardNumberField(
  { value, onChangeValue, focused, label = 'CARD NUMBER', light, style, ...rest },
  ref,
) {
  // Format locally so the "4000 0000 0000 0000" grouping is applied on every keystroke, even
  // when typing fast. Previously the formatted text round-tripped through the (heavy) parent
  // screen's re-render; fast keystrokes overtook it and the raw, unspaced digits stuck.
  const [text, setText] = useState(() => formatCardNumber(value));
  const [, forceSync] = useState(0);

  // Follow external changes only (e.g. the parent clearing the field) — never our own
  // in-flight updates, which can briefly lag because they're sent at low priority.
  const latestSentRef = React.useRef(value);
  const sentRef = React.useRef<Set<string>>(new Set([value]));
  useEffect(() => {
    if (sentRef.current.has(value)) {
      // One of our own updates landing (possibly an older one) — ignore; drop history once caught up.
      if (value === latestSentRef.current) sentRef.current = new Set([value]);
      return;
    }
    latestSentRef.current = value;
    sentRef.current = new Set([value]);
    setText(formatCardNumber(value));
  }, [value]);

  const handleChangeText = (t: string) => {
    const digits = digitsOnly(t).slice(0, cardLengthFor(detectNetwork(t)));
    const formatted = formatCardNumber(digits);
    setText(formatted);
    // Native text lacks the spaces but our state already equals `formatted`: re-render anyway so
    // TextInput pushes the spaced value back to the native field.
    if (t !== formatted) forceSync((n) => n + 1);
    // Parent re-render is heavy; keep it off the typing path.
    latestSentRef.current = digits;
    sentRef.current.add(digits);
    startTransition(() => onChangeValue(digits));
  };

  const info = getCardNumberInfo(digitsOnly(text));
  return (
    <View style={styles.group}>
      <Text style={[styles.label, light && styles.labelLight]}>{label}</Text>
      <View style={[styles.box, light && styles.boxLight, focused && styles.boxFocused, !!info.error && styles.boxError]}>
        <TextInput
          ref={ref}
          {...rest}
          style={[styles.input, light && styles.inputLight, style]}
          value={text}
          onChangeText={handleChangeText}
          keyboardType="number-pad"
          maxLength={19}
          placeholder="0000 0000 0000 0000"
          placeholderTextColor={light ? '#94a3b8' : '#52525B'}
          autoComplete="off"
          textContentType="none"
          autoCorrect={false}
          importantForAutofill="noExcludeDescendants"
        />
        <View style={styles.mark}>
          <CardNetworkMark network={info.network} size={0.85} color={light ? '#1A1F71' : '#FFFFFF'} />
        </View>
      </View>
      {info.error ? <Text style={styles.error}>{info.error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  group: { width: '100%', marginBottom: 14 },
  label: { color: '#A1A1AA', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  labelLight: { color: '#64748b' },
  boxLight: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0' },
  inputLight: { color: '#0f172a' },
  boxFocused: { borderColor: '#8B5CF6', backgroundColor: 'rgba(139,92,246,0.08)' },
  boxError: { borderColor: '#ef4444' },
  input: { flex: 1, color: '#FFFFFF', fontSize: 18, fontWeight: '600', letterSpacing: 1.5, paddingVertical: 0 },
  mark: { marginLeft: 10, minWidth: 30, alignItems: 'flex-end' },
  error: { color: '#f87171', fontSize: 12.5, marginTop: 6 },
  networkText: { color: '#FFFFFF', fontWeight: '800', letterSpacing: 0.5 },
  visaText: { fontStyle: 'italic', fontWeight: '900', letterSpacing: 1 },
});
