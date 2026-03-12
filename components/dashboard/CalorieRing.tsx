import { View, StyleSheet, Text } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { ThemeColors, Typography } from '../../constants/theme';

export interface CalorieRingProps {
  consumed: number;
  goal: number;
  burned?: number;
  size?: number;
  strokeWidth?: number;
  variant?: 'default' | 'compact';
}

export function CalorieRing({
  consumed,
  goal,
  burned = 0,
  size: sizeProp,
  strokeWidth: strokeProp,
  variant = 'default',
}: CalorieRingProps): React.ReactElement {
  const remaining = Math.max(0, goal + burned - consumed);
  const pct = goal > 0 ? Math.min(1, consumed / goal) : 0;
  const isCompact = variant === 'compact';
  const size = sizeProp ?? (isCompact ? 160 : 180);
  const stroke = strokeProp ?? (isCompact ? 14 : 14);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference * (1 - pct);

  const trackColor = isCompact ? '#F0F0F8' : 'rgba(255,255,255,0.1)';
  const progressColor = isCompact ? ThemeColors.primary : '#6C63FF';
  const numberFill = isCompact ? ThemeColors.textPrimary : '#F0F0F8';
  const labelFill = isCompact ? ThemeColors.textTertiary : 'rgba(255,255,255,0.8)';

  return (
    <View style={[styles.wrapper, isCompact && styles.wrapperCompact, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={progressColor}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <SvgText
          x={size / 2}
          y={size / 2 - 6}
          textAnchor="middle"
          fontSize={isCompact ? 26 : 28}
          fontWeight="700"
          fill={numberFill}
        >
          {Math.round(remaining)}
        </SvgText>
        <SvgText
          x={size / 2}
          y={size / 2 + 16}
          textAnchor="middle"
          fontSize={11}
          fill={labelFill}
        >
          kcal left
        </SvgText>
      </Svg>
      {!isCompact && (
        <View style={styles.legend}>
          <Text style={[styles.legendText, { fontFamily: Typography.fontBody }]}>Eaten {consumed}</Text>
          <Text style={[styles.legendText, { fontFamily: Typography.fontBody }]}>Goal {goal}</Text>
          {burned > 0 && (
            <Text style={[styles.legendText, { fontFamily: Typography.fontBody }]}>Burned {burned}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', marginVertical: 16 },
  wrapperCompact: { marginVertical: 0 },
  legend: { marginTop: 12, flexDirection: 'row', gap: 16 },
  legendText: { color: 'rgba(255,255,255,0.8)' },
});
