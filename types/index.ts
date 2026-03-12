export type BiologicalSex = 'male' | 'female' | 'other';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'athlete';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type WeightUnit = 'kg' | 'lbs';
export type HeightUnit = 'cm' | 'ft';
export type WaterUnit = 'ml' | 'oz';

export interface Profile {
  readonly id: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
  readonly avatar_url: string | null;
  readonly date_of_birth: string | null;
  readonly biological_sex: BiologicalSex | null;
  readonly height_cm: number | null;
  readonly weight_kg: number | null;
  readonly goal_type: GoalType | null;
  readonly target_weight_kg: number | null;
  readonly weekly_pace_kg: number | null;
  readonly activity_level: ActivityLevel | null;
  readonly calorie_goal: number | null;
  readonly protein_goal_g: number | null;
  readonly carbs_goal_g: number | null;
  readonly fat_goal_g: number | null;
  readonly water_goal_ml: number | null;
  readonly step_goal: number | null;
  readonly unit_system: 'metric' | 'imperial';
  readonly weight_unit: 'kg' | 'lbs';
  readonly height_unit: 'cm' | 'ft';
  readonly water_unit: 'ml' | 'oz';
  readonly dark_mode: boolean;
  readonly onboarding_complete: boolean;
}

export interface FoodItem {
  readonly id: string;
  readonly user_id: string | null;
  readonly name: string;
  readonly brand: string | null;
  readonly barcode: string | null;
  readonly image_url: string | null;
  readonly serving_size_g: number | null;
  readonly serving_unit: string;
  readonly calories_per_100g: number;
  readonly protein_per_100g: number;
  readonly carbs_per_100g: number;
  readonly fat_per_100g: number;
  readonly fibre_per_100g: number | null;
  readonly sugar_per_100g: number | null;
  readonly sodium_per_100mg: number | null;
  readonly source: 'openfoodfacts' | 'manual' | 'ai';
  readonly is_favourite: boolean;
}

export interface FoodLogEntry {
  readonly id: string;
  readonly user_id: string;
  readonly food_item_id: string | null;
  readonly log_date: string;
  readonly meal_type: MealType;
  readonly serving_amount: number;
  readonly serving_unit: string;
  readonly calories: number;
  readonly protein_g: number;
  readonly carbs_g: number;
  readonly fat_g: number;
  readonly notes: string | null;
}

export interface MacroTargets {
  readonly protein_g: number;
  readonly carbs_g: number;
  readonly fat_g: number;
}

