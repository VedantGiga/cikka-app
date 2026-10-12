import { Stack } from 'expo-router';
import { Platform } from 'react-native';

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'ios' ? 'default' : 'fade_from_bottom',
        animationDuration: 180,
        contentStyle: { backgroundColor: '#09070C', width: '100%', flex: 1 },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="wallet" />
      <Stack.Screen 
        name="add-card" 
        options={{
          animation: 'fade',
          animationDuration: 260,
        }}
      />
      <Stack.Screen name="schedule-options" />
      <Stack.Screen name="payment-options" />
      <Stack.Screen name="reward-3d-experience" />
      <Stack.Screen name="upi-processing" />
      <Stack.Screen name="payment-success" />
      <Stack.Screen name="payment-processing" />
      <Stack.Screen name="otp-verification" />
      <Stack.Screen name="mall-order-placed" />
      <Stack.Screen 
        name="mall-category" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen name="mall-product" />
      <Stack.Screen name="ratings-reviews" />
      <Stack.Screen 
        name="cart" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen name="notifications" />
      <Stack.Screen 
        name="orders" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen 
        name="favorites" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen name="saved-cards" />
      <Stack.Screen 
        name="payment-history" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen 
        name="history" 
        options={{
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      />
      <Stack.Screen name="profile" />
      <Stack.Screen 
        name="reward-product" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }} 
      />
      <Stack.Screen name="reward-cart" />
      <Stack.Screen name="reward-checkout" />
      <Stack.Screen name="coupon-detail" />
      <Stack.Screen 
        name="coupon-success" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }} 
      />
      <Stack.Screen name="help-support" />
    </Stack>
  );
}
