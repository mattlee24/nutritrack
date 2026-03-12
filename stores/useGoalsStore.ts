import { create } from 'zustand';

interface GoalsState {
  readonly calorieGoal: number | null;
  readonly proteinGoal: number | null;
  readonly carbsGoal: number | null;
  readonly fatGoal: number | null;
  readonly waterGoalMl: number | null;
  readonly stepGoal: number | null;
  readonly setGoals: (goals: {
    calorieGoal?: number | null;
    proteinGoal?: number | null;
    carbsGoal?: number | null;
    fatGoal?: number | null;
    waterGoalMl?: number | null;
    stepGoal?: number | null;
  }) => void;
}

export const useGoalsStore = create<GoalsState>((set) => ({
  calorieGoal: null,
  proteinGoal: null,
  carbsGoal: null,
  fatGoal: null,
  waterGoalMl: null,
  stepGoal: null,
  setGoals: (goals) =>
    set((state) => ({
      calorieGoal: goals.calorieGoal ?? state.calorieGoal,
      proteinGoal: goals.proteinGoal ?? state.proteinGoal,
      carbsGoal: goals.carbsGoal ?? state.carbsGoal,
      fatGoal: goals.fatGoal ?? state.fatGoal,
      waterGoalMl: goals.waterGoalMl ?? state.waterGoalMl,
      stepGoal: goals.stepGoal ?? state.stepGoal,
    })),
}));

