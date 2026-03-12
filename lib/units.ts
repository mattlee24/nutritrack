import type { WeightUnit, HeightUnit, WaterUnit } from '../types';

// ─── Weight (kg ↔ lbs) ───

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.205 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.205) * 10) / 10;
}

export function formatWeight(kg: number | null, unit: WeightUnit): string {
  if (kg == null) return '—';
  if (unit === 'lbs') return `${kgToLbs(kg)} lbs`;
  return `${kg} kg`;
}

export function toMetricWeight(value: number, unit: WeightUnit): number {
  return unit === 'lbs' ? lbsToKg(value) : value;
}

export function displayWeight(kg: number | null, unit: WeightUnit): number {
  if (kg == null) return 0;
  return unit === 'lbs' ? kgToLbs(kg) : kg;
}

export function weightLabel(unit: WeightUnit): string {
  return unit === 'lbs' ? 'lbs' : 'kg';
}

// ─── Height (cm ↔ ft/in) ───

export function cmToFeetAndInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches: inches === 12 ? 0 : inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

export function formatHeight(cm: number | null, unit: HeightUnit): string {
  if (cm == null) return '—';
  if (unit === 'ft') {
    const { feet, inches } = cmToFeetAndInches(cm);
    return `${feet}'${inches}"`;
  }
  return `${cm} cm`;
}

export function toMetricHeight(feet: number, inches: number): number {
  return feetInchesToCm(feet, inches);
}

export function displayHeightCm(cm: number | null): number {
  return cm ?? 0;
}

export function heightLabel(unit: HeightUnit): string {
  return unit === 'ft' ? 'ft/in' : 'cm';
}

// ─── Water (ml ↔ oz) ───

const ML_PER_OZ = 29.5735;

export function mlToOz(ml: number): number {
  return Math.round(ml / ML_PER_OZ);
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_OZ);
}

export function formatWater(ml: number | null, unit: WaterUnit): string {
  if (ml == null) return '—';
  if (unit === 'oz') return `${mlToOz(ml)} oz`;
  return `${ml} ml`;
}

export function formatWaterValue(ml: number, unit: WaterUnit): number {
  return unit === 'oz' ? mlToOz(ml) : ml;
}

export function toMetricWater(value: number, unit: WaterUnit): number {
  return unit === 'oz' ? ozToMl(value) : value;
}

export function waterLabel(unit: WaterUnit): string {
  return unit === 'oz' ? 'oz' : 'ml';
}

// ─── EditGoalModal helpers ───

export function weightRange(unit: WeightUnit): { min: number; max: number } {
  return unit === 'lbs' ? { min: 66, max: 660 } : { min: 30, max: 300 };
}

export function heightRange(unit: HeightUnit): { min: number; max: number } {
  return unit === 'cm' ? { min: 100, max: 250 } : { min: 39, max: 98 };
}

export function waterRange(unit: WaterUnit): { min: number; max: number } {
  return unit === 'oz' ? { min: 17, max: 169 } : { min: 500, max: 5000 };
}
