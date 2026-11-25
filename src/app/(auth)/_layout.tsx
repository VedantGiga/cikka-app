import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        navigationBarColor: 'transparent',
        navigationBarTranslucent: true,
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
          animation: 'fade',
          animationDuration: 220,
        }}
      />
      <Stack.Screen
        name="otp"
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen name="pan" />
      <Stack.Screen
        name="profile-verified"
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen name="first-card" />
      <Stack.Screen
        name="card-success"
        options={{
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="welcome-film"
        options={{
          animation: 'none',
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
