import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="onboarding"
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen
        name="mobile"
        options={{
          animation: 'slide_from_bottom',
          animationDuration: 420,
        }}
      />
      <Stack.Screen name="otp" />
      <Stack.Screen name="pan" />
      <Stack.Screen name="verify" />
    </Stack>
  );
}
