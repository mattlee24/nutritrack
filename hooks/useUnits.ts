import { useCallback } from 'react';
import { useProfile } from './useTodayData';
import type { WeightUnit, HeightUnit, WaterUnit } from '../types';
import {
  formatWeight, formatHeight, formatWater,
  formatWaterValue, displayWeight,
  weightLabel, heightLabel, waterLabel,
} from '../lib/units';

export function useUnits() {
  const { data: profile } = useProfile();

  const weightUnit: WeightUnit = profile?.weight_unit ?? 'kg';
  const heightUnit: HeightUnit = profile?.height_unit ?? 'cm';
  const waterUnit: WaterUnit = profile?.water_unit ?? 'ml';

  const fmtWeight = useCallback(
    (kg: number | null) => formatWeight(kg, weightUnit),
    [weightUnit],
  );

  const fmtHeight = useCallback(
    (cm: number | null) => formatHeight(cm, heightUnit),
    [heightUnit],
  );

  const fmtWater = useCallback(
    (ml: number | null) => formatWater(ml, waterUnit),
    [waterUnit],
  );

  const fmtWaterValue = useCallback(
    (ml: number) => formatWaterValue(ml, waterUnit),
    [waterUnit],
  );

  const dispWeight = useCallback(
    (kg: number | null) => displayWeight(kg, weightUnit),
    [weightUnit],
  );

  return {
    weightUnit,
    heightUnit,
    waterUnit,
    fmtWeight,
    fmtHeight,
    fmtWater,
    fmtWaterValue,
    dispWeight,
    wLabel: weightLabel(weightUnit),
    hLabel: heightLabel(heightUnit),
    wtrLabel: waterLabel(waterUnit),
  };
}
