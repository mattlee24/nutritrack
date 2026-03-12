import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useAuthStore } from '../stores/useAuthStore';
import { getSession, onAuthStateChange } from '../lib/auth';
import { getProfile } from '../lib/profiles';
import { AppAlertProvider } from '../components/modals/AppAlert';
import '../global.css';

const RootLayout = (): ReactNode => {
  const [queryClient] = useState(() => new QueryClient());
  const [ready, setReady] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const setUser = useAuthStore((s) => s.setUser);
  const setOnboardingComplete = useAuthStore((s) => s.setOnboardingComplete);

  const [fontsLoaded] = useFonts({
    Outfit_700Bold: require('@expo-google-fonts/outfit/Outfit_700Bold.ttf'),
    Outfit_600SemiBold: require('@expo-google-fonts/outfit/Outfit_600SemiBold.ttf'),
    Outfit_500Medium: require('@expo-google-fonts/outfit/Outfit_500Medium.ttf'),
    Inter_400Regular: require('@expo-google-fonts/inter/Inter_400Regular.ttf'),
    Inter_500Medium: require('@expo-google-fonts/inter/Inter_500Medium.ttf'),
  });

  useEffect(() => {
    const sub = NetInfo.addEventListener((state) => setIsConnected(state.isConnected));
    return () => sub();
  }, []);

  useEffect(() => {
    let mounted = true;

    const init = async (): Promise<void> => {
      const { user } = await getSession();
      if (!mounted) return;
      if (user) {
        setUser(user.id);
        const profile = await getProfile(user.id);
        if (profile) setOnboardingComplete(profile.onboarding_complete);
      } else {
        setUser(null);
        setOnboardingComplete(false);
      }
      setReady(true);
    };

    init();
    const unsubscribe = onAuthStateChange(async (user) => {
      if (!mounted) return;
      if (user) {
        setUser(user.id);
        const profile = await getProfile(user.id);
        setOnboardingComplete(profile?.onboarding_complete ?? false);
      } else {
        setUser(null);
        setOnboardingComplete(false);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [setUser, setOnboardingComplete]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AppAlertProvider>
        <StatusBar style="light" />
        {isConnected === false && (
          <View style={{ padding: 8, backgroundColor: '#FFB547', alignItems: 'center' }}>
            <Text style={{ color: '#0A0A0F', fontSize: 12 }}>You're offline. Changes will sync when back online.</Text>
          </View>
        )}
        <Stack screenOptions={{ headerShown: false }} />
      </AppAlertProvider>
    </QueryClientProvider>
  );
};

export default RootLayout;

