import { create } from 'zustand';
import type { MealType } from '../types';

interface FoodLogSelectionState {
  readonly selectedDate: string;
  readonly focusedMeal: MealType | null;
  readonly setSelectedDate: (date: string) => void;
  readonly setFocusedMeal: (meal: MealType | null) => void;
}

export const useFoodLogStore = create<FoodLogSelectionState>((set) => ({
  selectedDate: new Date().toISOString().slice(0, 10),
  focusedMeal: null,
  setSelectedDate: (date: string) => set({ selectedDate: date }),
  setFocusedMeal: (meal: MealType | null) => set({ focusedMeal: meal }),
}));

