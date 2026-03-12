import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ThemeColors } from '../../constants/theme';

const AuthLayout = (): ReactNode => {
  return (
    <>
      <StatusBar style="dark" backgroundColor="#F7F8FC" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: ThemeColors.background },
        }}
      />
    </>
  );
};

export default AuthLayout;

