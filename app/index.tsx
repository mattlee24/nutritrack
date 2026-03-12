import { Redirect } from 'expo-router';
import { useAuthStore } from '../stores/useAuthStore';

export default function Index(): React.ReactElement {
  const { userId, onboardingComplete } = useAuthStore();

  if (!userId) {
    return <Redirect href="/(auth)/welcome" />;
  }
  if (!onboardingComplete) {
    return <Redirect href="/(auth)/onboarding/step-1-profile" />;
  }
  return <Redirect href="/(tabs)" />;
}
