import { create } from 'zustand';

interface FastingState {
  readonly isFasting: boolean;
  readonly currentStartTime: string | null;
  readonly targetDurationHours: number | null;
  readonly setFasting: (isFasting: boolean, startTime?: string | null) => void;
  readonly setTargetDurationHours: (hours: number | null) => void;
}

export const useFastingStore = create<FastingState>((set) => ({
  isFasting: false,
  currentStartTime: null,
  targetDurationHours: null,
  setFasting: (isFasting: boolean, startTime: string | null = null) =>
    set({ isFasting, currentStartTime: startTime }),
  setTargetDurationHours: (hours: number | null) => set({ targetDurationHours: hours }),
}));

