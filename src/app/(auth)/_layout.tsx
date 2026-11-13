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
          animation: 'none',
        }}
      />
      <Stack.Screen
        name="otp"
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen name="pan" />
      <Stack.Screen name="first-card" />
      <Stack.Screen
        name="card-success"
        options={{
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="security-choice"
        options={{
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="verify"
        options={{
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}
