import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import PaySeeAllScreen from '../../screens/PaySeeAllScreen';
import { PayServiceItem } from '../../constants/payServicesCatalog';

export default function PaySeeAllRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const initialCategory = typeof params.category === 'string' ? params.category : 'ott-subscriptions';

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)/pay' as any);
    }
  }, [router]);

  const handleSelectService = useCallback(
    (service: PayServiceItem) => {
      const targetRoute = service.route || 'cikka-pay-service';
      const targetCategory = service.setuCategory || service.name;

      router.push({
        pathname: `/(main)/${targetRoute}` as any,
        params: {
          category: targetCategory,
          title: service.name,
          serviceId: service.id,
          billerId: service.billerId,
        },
      } as any);
    },
    [router]
  );

  return (
    <PaySeeAllScreen
      initialCategory={initialCategory}
      onBack={handleBack}
      onSelectService={handleSelectService}
    />
  );
}

