import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ThemeColors } from '../../constants/theme';

/** Convert HH:mm to angle (0 = 0h, 360 = 24h). 12:00 = 0°, 18:00 = 90°. */
function timeToAngle(hh: number, mm: number): number {
  const totalMinutes = hh * 60 + mm;
  return (totalMinutes / (24 * 60)) * 360;
}

/** Angle in degrees to radians, then to x,y on unit circle (0° = top, clockwise). */
function angleToXY(angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: 50 + 45 * Math.cos(rad), y: 50 + 45 * Math.sin(rad) };
}

export interface FastingWindowArcProps {
  /** Eating window start "HH:mm" (e.g. "12:00") */
  startTime: string;
  /** Eating window end "HH:mm" (e.g. "20:00") */
  endTime: string;
}

export function FastingWindowArc({ startTime, endTime }: FastingWindowArcProps): ReactNode {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startAngle = timeToAngle(startH, startM);
  let endAngle = timeToAngle(endH, endM);
  if (endAngle <= startAngle) endAngle += 360;

  const r = 45;
  const cx = 50;
  const cy = 50;
  const startXY = angleToXY(startAngle);
  const endXY = angleToXY(endAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  const eatingD = `M ${startXY.x} ${startXY.y} A ${r} ${r} 0 ${large} 1 ${endXY.x} ${endXY.y}`;

  return (
    <View style={{ width: 200, height: 200, alignSelf: 'center' }}>
      <Svg width={200} height={200} viewBox="0 0 100 100">
        {/* Full circle background (fasting) */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={ThemeColors.border}
          strokeWidth={8}
        />
        {/* Eating window arc */}
        <Path
          d={eatingD}
          fill="none"
          stroke={ThemeColors.primary}
          strokeWidth={8}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
