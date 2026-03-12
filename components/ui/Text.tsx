import type { ReactNode } from 'react';
import { Text as RNText, TextProps as RNTextProps, useColorScheme } from 'react-native';

type TextVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';

export interface TextProps extends RNTextProps {
  readonly variant?: TextVariant;
  readonly children: ReactNode;
}

const getFontSizeForVariant = (variant: TextVariant): number => {
  switch (variant) {
    case 'display':
      return 32;
    case 'h1':
      return 28;
    case 'h2':
      return 24;
    case 'h3':
      return 20;
    case 'caption':
      return 12;
    case 'label':
      return 13;
    default:
      return 16;
  }
};

export const Text = ({ variant = 'body', style, children, ...rest }: TextProps): ReactNode => {
  const scheme = useColorScheme();
  const isDark = scheme !== 'light';

  return (
    <RNText
      {...rest}
      style={[
        {
          fontSize: getFontSizeForVariant(variant),
          color: isDark ? '#F0F0F8' : '#0A0A0F',
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
};

