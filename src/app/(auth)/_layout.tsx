import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="mobile" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="pan" />
      <Stack.Screen name="verify" />
    </Stack>
  );
}
