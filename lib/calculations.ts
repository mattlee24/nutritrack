import type { ActivityLevel, GoalType, MacroTargets } from '../types';

/** Minimum daily calories for weight loss (safety floor). */
export const MIN_CALORIE_DAILY_MALE = 1500;
export const MIN_CALORIE_DAILY_FEMALE = 1200;

export const calculateBMR = (
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: 'male' | 'female' | 'other',
): number => {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  if (sex === 'male') {
    return base + 5;
  }
  if (sex === 'female') {
    return base - 161;
  }
  return base - 78;
};

export const calculateTDEE = (bmr: number, activityLevel: ActivityLevel): number => {
  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
    athlete: 1.9,
  };
  return bmr * multipliers[activityLevel];
};

export const calculateCalorieGoal = (
  tdee: number,
  goalType: GoalType,
  weeklyPaceKg: number,
): number => {
  const caloriesPerKg = 7700;
  const dailyAdjustment = (weeklyPaceKg * caloriesPerKg) / 7;
  if (goalType === 'maintain') return Math.round(tdee);
  return Math.round(tdee + dailyAdjustment);
};

export interface CalorieGoalResult {
  calorieGoal: number;
  weeksToGoal: number | null;
  isCapped: boolean;
  minCalorie: number;
}

/**
 * Calorie goal with safety floor for loss, and estimated weeks to reach target.
 * For loss: caps at MIN_CALORIE_DAILY_* so daily intake never goes below safe minimum.
 */
export function calculateCalorieGoalWithFloor(
  tdee: number,
  goalType: GoalType,
  weeklyPaceKg: number,
  currentWeightKg: number,
  targetWeightKg: number,
  sex: 'male' | 'female' | 'other',
): CalorieGoalResult {
  const minCalorie =
    sex === 'male' ? MIN_CALORIE_DAILY_MALE : sex === 'female' ? MIN_CALORIE_DAILY_FEMALE : Math.min(MIN_CALORIE_DAILY_MALE, MIN_CALORIE_DAILY_FEMALE);

  if (goalType === 'maintain') {
    return { calorieGoal: Math.round(tdee), weeksToGoal: null, isCapped: false, minCalorie };
  }

  let rawGoal = calculateCalorieGoal(tdee, goalType, weeklyPaceKg);
  let isCapped = false;

  if (goalType === 'lose' && rawGoal < minCalorie) {
    rawGoal = minCalorie;
    isCapped = true;
  }

  const kgDiff = Math.abs(targetWeightKg - currentWeightKg);
  let weeksToGoal: number | null = null;
  if (kgDiff > 0 && goalType !== 'maintain') {
    const caloriesPerKg = 7700;
    if (goalType === 'lose') {
      const deficitPerWeek = (tdee - rawGoal) * 7;
      weeksToGoal = deficitPerWeek > 0 ? (kgDiff * caloriesPerKg) / deficitPerWeek : null;
    } else {
      const surplusPerWeek = (rawGoal - tdee) * 7;
      weeksToGoal = surplusPerWeek > 0 ? (kgDiff * caloriesPerKg) / surplusPerWeek : null;
    }
  }

  return {
    calorieGoal: rawGoal,
    weeksToGoal: weeksToGoal != null ? Math.round(weeksToGoal * 10) / 10 : null,
    isCapped,
    minCalorie,
  };
}

export const calculateMacroTargets = (calorieGoal: number, _goalType: GoalType): MacroTargets => {
  const proteinCalories = calorieGoal * 0.3;
  const carbCalories = calorieGoal * 0.4;
  const fatCalories = calorieGoal * 0.3;

  return {
    protein_g: proteinCalories / 4,
    carbs_g: carbCalories / 4,
    fat_g: fatCalories / 9,
  };
};

export const calculateBMI = (weightKg: number, heightCm: number): number => {
  const heightM = heightCm / 100;
  if (heightM <= 0) {
    return 0;
  }
  return weightKg / (heightM * heightM);
};

export const getBMICategory = (bmi: number): string => {
  if (bmi <= 0) {
    return 'unknown';
  }
  if (bmi < 18.5) {
    return 'underweight';
  }
  if (bmi < 25) {
    return 'normal';
  }
  if (bmi < 30) {
    return 'overweight';
  }
  return 'obese';
};

export const calculateNetCalories = (
  calorieGoal: number,
  caloriesBurned: number,
  caloriesConsumed: number,
): number => {
  return calorieGoal + caloriesBurned - caloriesConsumed;
};

