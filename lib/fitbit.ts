import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';

const FITBIT_AUTH_URL = 'https://www.fitbit.com/oauth2/authorize';
const FITBIT_TOKEN_URL = 'https://api.fitbit.com/oauth2/token';
const SCOPES = ['activity', 'heartrate', 'profile', 'sleep', 'weight'].join(' ');
const STORE_KEY_ACCESS = 'fitbit_access_token';
const STORE_KEY_REFRESH = 'fitbit_refresh_token';
const STORE_KEY_EXPIRES = 'fitbit_token_expires';

export function getFitbitAuthUrl(): string {
  const clientId = process.env.EXPO_PUBLIC_FITBIT_CLIENT_ID ?? '';
  const redirectUri = AuthSession.makeRedirectUri({ path: 'fitbit' });
  return `${FITBIT_AUTH_URL}?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(SCOPES)}`;
}

export async function saveFitbitTokens(access: string, refresh: string, expiresIn: number): Promise<void> {
  const expiresAt = Date.now() + expiresIn * 1000;
  await SecureStore.setItemAsync(STORE_KEY_ACCESS, access);
  await SecureStore.setItemAsync(STORE_KEY_REFRESH, refresh);
  await SecureStore.setItemAsync(STORE_KEY_EXPIRES, String(expiresAt));
}

export async function getFitbitAccessToken(): Promise<string | null> {
  const access = await SecureStore.getItemAsync(STORE_KEY_ACCESS);
  const expires = await SecureStore.getItemAsync(STORE_KEY_EXPIRES);
  if (!access || !expires) return null;
  if (Date.now() >= Number(expires)) return null; // TODO: refresh token flow
  return access;
}

export async function clearFitbitTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(STORE_KEY_ACCESS);
  await SecureStore.deleteItemAsync(STORE_KEY_REFRESH);
  await SecureStore.deleteItemAsync(STORE_KEY_EXPIRES);
}
