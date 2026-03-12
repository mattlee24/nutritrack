import type { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, Pattern, Circle, Rect, G, Ellipse, Path } from 'react-native-svg';
import { ThemeColors } from '../../constants/theme';

/** Dot grid pattern for hero background */
export const HeroDotPattern = (): ReactNode => (
  <Svg width="100%" height="100%" style={{ position: 'absolute', top: 0, left: 0 }}>
    <Defs>
      <Pattern id="heroDots" width={20} height={20} patternUnits="userSpaceOnUse">
        <Circle cx={2} cy={2} r={1} fill="#000" fillOpacity={0.06} />
      </Pattern>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#heroDots)" />
  </Svg>
);

/** Stylised plate/bowl (geometric shapes) in indigo/green/amber with optional outer glow */
export const HeroGraphic = (): ReactNode => (
  <View style={styles.container}>
    <Svg width={220} height={220} viewBox="0 0 220 220">
      <G>
        {/* Plate base - ellipse */}
        <Ellipse
          cx={110}
          cy={130}
          rx={75}
          ry={22}
          fill={ThemeColors.primary}
          fillOpacity={0.2}
        />
        {/* Bowl arc / plate rim - indigo */}
        <Path
          d="M 40 95 Q 110 50 180 95 L 175 115 Q 110 75 45 115 Z"
          fill="none"
          stroke={ThemeColors.primary}
          strokeWidth={10}
          strokeLinecap="round"
          opacity={0.95}
        />
        {/* Inner circle - food area */}
        <Circle
          cx={110}
          cy={100}
          r={45}
          fill={ThemeColors.accentGreen}
          fillOpacity={0.25}
        />
        {/* Leaf / accent shape - green */}
        <Path
          d="M 95 85 Q 110 70 125 85 Q 110 100 95 85"
          fill={ThemeColors.accentGreen}
          fillOpacity={0.5}
        />
        {/* Small elements - amber */}
        <Circle cx={85} cy={105} r={12} fill={ThemeColors.accentAmber} fillOpacity={0.5} />
        <Circle cx={130} cy={110} r={8} fill={ThemeColors.accentAmber} fillOpacity={0.6} />
        <Circle cx={110} cy={120} r={6} fill={ThemeColors.primary} fillOpacity={0.4} />
      </G>
    </Svg>
  </View>
);

const styles = StyleSheet.create({
  container: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ThemeColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 40,
    elevation: 12,
  },
});
