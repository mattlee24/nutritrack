import type { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { ThemeColors } from '../../constants/theme';

export interface OnboardingProgressBarProps {
  currentStep: number;
  totalSteps?: number;
}

export const OnboardingProgressBar = ({
  currentStep,
  totalSteps = 4,
}: OnboardingProgressBarProps): ReactNode => {
  return (
    <View style={styles.container}>
      {Array.from({ length: totalSteps }, (_, i) => {
        const isCompleted = i < currentStep;
        const isCurrent = i === currentStep - 1;
        const isUpcoming = i > currentStep - 1;
        return (
          <View
            key={i}
            style={[
              styles.segment,
              isCompleted && styles.segmentCompleted,
              isCurrent && styles.segmentCurrent,
              isUpcoming && styles.segmentUpcoming,
              i < totalSteps - 1 && styles.segmentWithGap,
            ]}
          />
        );
      })}
    </View>
  );
};

const segmentBase = {
  height: 4,
  borderRadius: 100,
  flex: 1,
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 24,
  },
  segment: {
    ...segmentBase,
    backgroundColor: ThemeColors.border,
  },
  segmentCompleted: {
    backgroundColor: ThemeColors.primary,
  },
  segmentCurrent: {
    backgroundColor: ThemeColors.primary,
  },
  segmentUpcoming: {
    backgroundColor: ThemeColors.border,
  },
  segmentWithGap: {
    marginRight: 0,
  },
});
