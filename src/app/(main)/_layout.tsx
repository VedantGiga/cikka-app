import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { BackHandler, Platform } from 'react-native';
import { cancelLegacyLocalDueReminders, subscribeToNotificationTaps } from '@/services/pushNotifications.service';
import { routeNotificationData, trackNotificationOpened } from '@/utils/notificationNavigation';

export default function MainLayout() {
  const isWeb = Platform.OS === 'web';
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    void cancelLegacyLocalDueReminders();
  }, []);

  useEffect(() => {
    return subscribeToNotificationTaps(({ notificationId, url, screen, params }) => {
      trackNotificationOpened(notificationId);
      routeNotificationData(router as any, { url, screen, params });
    });
  }, [router]);

  // Never allow hardware back on a non-tab sub-screen to exit the app directly
  // when there is no stack history (e.g. after router.replace or deep-link); return to Home instead.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const inTabs = Array.isArray(segments) && (segments as string[]).includes('(tabs)');
      if (inTabs) return false;
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      router.replace('/(main)/(tabs)/home' as any);
      return true;
    });
    return () => sub.remove();
  }, [router, segments]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: isWeb ? 'none' : (Platform.OS === 'ios' ? 'default' : 'fade_from_bottom'),
        animationDuration: isWeb ? 0 : 180,
        contentStyle: { backgroundColor: '#FFFFFF', width: '100%', flex: 1 },
        navigationBarColor: 'transparent',
        navigationBarTranslucent: true,
      }}
    >
      <Stack.Screen 
        name="(tabs)" 
        options={{
          animation: 'none',
          animationDuration: 0,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen
        name="wallet"
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
        }}
      />
      <Stack.Screen 
        name="add-card" 
        options={{
          animation: 'none',
          animationDuration: 0,
          presentation: 'transparentModal',
        }}
      />
      <Stack.Screen name="schedule-options" />
      <Stack.Screen 
        name="payment-options" 
        options={{
          animation: 'none',
          animationDuration: 0,
        }}
      />
      <Stack.Screen name="reward-3d-experience" />
      <Stack.Screen name="upi-processing" />
      <Stack.Screen name="payment-success" />
      <Stack.Screen name="payment-processing" />
      <Stack.Screen name="otp-verification" />
      <Stack.Screen
        name="mall-order-placed"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="mall-categories" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="mall-category" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen
        name="mall-product"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen
        name="mall-checkout"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen
        name="ratings-reviews"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="rate-review" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="cart" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: 'transparent', flex: 1 },
        }}
      />
      <Stack.Screen
        name="my-coupons"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
          freezeOnBlur: false,
        }}
      />
      <Stack.Screen 
        name="orders" 
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="favorites" 
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen
        name="referral-terms"
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen
        name="saved-cards"
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
        }}
      />
      <Stack.Screen 
        name="payment-history" 
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          animationDuration: 0,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="history" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen name="profile" />
      <Stack.Screen 
        name="reward-product" 
        options={{ 
          presentation: 'card',
          animation: 'none',
          animationDuration: 0,
        }} 
      />
      <Stack.Screen name="reward-cart" />
      <Stack.Screen name="reward-checkout" />
      <Stack.Screen name="coupon-detail" />
      <Stack.Screen name="mobile-recharge" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="mobile-postpaid" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="electricity" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="dth" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="cable-tv" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="fastag" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="piped-gas" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="water" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="book-cylinder" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="insurance" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="loan-repayment" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="taxes" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="gst-payment" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="cikka-pay-service" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="pay-see-all" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen name="bill-pay" options={{ animation: 'none', animationDuration: 0, contentStyle: { backgroundColor: '#FFFFFF', flex: 1 } }} />
      <Stack.Screen 
        name="coupon-success" 
        options={{ 
          presentation: 'modal',
          animation: isWeb ? 'none' : 'slide_from_bottom',
        }} 
      />
      <Stack.Screen 
        name="help-support" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: '#F8F9FC', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="support-concierge" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: '#F8F9FC', flex: 1 },
        }}
      />
      <Stack.Screen 
        name="help-center" 
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          contentStyle: { backgroundColor: '#F8F9FC', flex: 1 },
        }}
      />
      <Stack.Screen
        name="statements"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#06060A', flex: 1 },
        }}
      />
      <Stack.Screen
        name="card-statements"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#F7F7FA', flex: 1 },
        }}
      />
      <Stack.Screen
        name="complete-profile"
        options={{
          // Same quick fade as payment-history: the Profile tab stays mounted underneath, so closing never flashes black.
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#f8fafc', flex: 1 },
        }}
      />
      <Stack.Screen
        name="security-settings"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#000000', flex: 1 },
        }}
      />
      <Stack.Screen
        name="add-address"
        options={{
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'fade',
          animationDuration: isWeb ? 0 : 120,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: '#FFFFFF', flex: 1 },
        }}
      />
      <Stack.Screen
        name="all-categories"
        options={{
          // Transparent modal keeps the Reward Store (tabs) rendered underneath,
          // so going back reveals it instantly instead of a black repaint.
          presentation: 'transparentModal',
          animation: isWeb ? 'none' : 'slide_from_right',
          animationDuration: isWeb ? 0 : 220,
          contentStyle: { backgroundColor: '#071426', flex: 1 },
        }}
      />
    </Stack>
  );
}
