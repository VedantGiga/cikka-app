import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import { Reward3DCanvas } from '@/components/rewards/Reward3DCanvas';
import { setAndroidNavBarDark, setAndroidNavBarLight } from '@/utils/navigationBar';

export interface Reward3DExperienceScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: {
    amount?: string | number;
    cashback?: number;
    ciPoints?: number;
    billTitle?: string;
    cardName?: string;
    paymentMethod?: string;
    subtitleCashback?: string;
    subtitleCiPoints?: string;
  };
}

export default function Reward3DExperienceScreen({
  onNavigate,
  onBack,
  data,
}: Reward3DExperienceScreenProps) {
  const billTitle = data?.billTitle || data?.cardName || 'HDFC Regalia Bill Payment';
  
  // Calculate dynamic cashback and points if not explicitly passed
  const numericAmount = typeof data?.amount === 'string'
    ? parseFloat(data.amount.replace(/[^0-9.]/g, '')) || 2347
    : typeof data?.amount === 'number'
    ? data.amount
    : 2347;

  const cashbackAmount = data?.cashback ?? (numericAmount > 0 ? Math.round(numericAmount) : 2347);
  const ciPointsAmount = data?.ciPoints ?? (numericAmount > 0 ? Math.round(numericAmount) : 2347);

  useEffect(() => {
    setAndroidNavBarLight();
    return () => {
      setAndroidNavBarDark();
    };
  }, []);

  const handleExploreStore = useCallback((rewardData: { cashback: number; ciPoints: number }) => {
    if (onNavigate) {
      onNavigate('rewards', {
        unlockedCashback: rewardData.cashback,
        unlockedCiPoints: rewardData.ciPoints,
        source: 'cikka-pay-reward',
      });
    } else if (onBack) {
      onBack();
    }
  }, [onNavigate, onBack]);

  const handleClose = useCallback(() => {
    if (onBack) {
      onBack();
    } else if (onNavigate) {
      onNavigate('pay');
    }
  }, [onBack, onNavigate]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#050408" hidden />
      <Reward3DCanvas
        cashbackAmount={cashbackAmount}
        ciPointsAmount={ciPointsAmount}
        billTitle={billTitle}
        subtitleCashback={data?.subtitleCashback || `Instant Cash Credit for ${billTitle}`}
        subtitleCiPoints={data?.subtitleCiPoints || `Rewards Credited for ${billTitle}`}
        onExploreStore={handleExploreStore}
        onClose={handleClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050408',
    width: '100%',
    height: '100%',
  },
});
