import { create } from 'zustand';

interface AuthState {
  readonly userId: string | null;
  readonly onboardingComplete: boolean;
  readonly setUser: (userId: string | null) => void;
  readonly setOnboardingComplete: (complete: boolean) => void;
  readonly signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  userId: null,
  onboardingComplete: false,
  setUser: (userId: string | null) => set({ userId }),
  setOnboardingComplete: (complete: boolean) => set({ onboardingComplete: complete }),
  signOut: () => set({ userId: null, onboardingComplete: false }),
}));

