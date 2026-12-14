import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import CardStatementsScreen from '../../screens/CardStatementsScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function CardStatementsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();

  return (
    <CardStatementsScreen
      onNavigate={(screen: string, data?: any) => {
        handleMainNavigate(router, screen, data);
      }}
      onBack={() => {
        goBackOrToTab(router, 'pay');
      }}
      data={{
        cardId: Array.isArray(params?.cardId) ? params.cardId[0] : params?.cardId,
        bankName: Array.isArray(params?.bankName) ? params.bankName[0] : params?.bankName,
        last4: Array.isArray(params?.last4) ? params.last4[0] : params?.last4,
        dueText: Array.isArray(params?.dueText) ? params.dueText[0] : params?.dueText,
        dueAmount: Array.isArray(params?.dueAmount) ? params.dueAmount[0] : params?.dueAmount,
        network: Array.isArray(params?.network) ? params.network[0] : params?.network,
      }}
    />
  );
}
