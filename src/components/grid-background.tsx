import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, Pattern, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useThemeColor } from 'heroui-native';
import { BrandColors } from '@/constants/theme';

export function GridBackground() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const border = useThemeColor('border');
  const accent = useThemeColor('accent');
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="absolute inset-0 overflow-hidden">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={`${id}blue`} cx="100%" cy="0%" rx="95%" ry="55%">
            <Stop offset="0" stopColor={BrandColors.petrol} stopOpacity={0.32} />
            <Stop offset="1" stopColor={BrandColors.petrol} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`${id}lower`} cx="0%" cy="100%" rx="85%" ry="45%">
            <Stop offset="0" stopColor={BrandColors.petrol} stopOpacity={0.2} />
            <Stop offset="1" stopColor={BrandColors.petrol} stopOpacity={0} />
          </RadialGradient>
          <Pattern id={`${id}grid`} width={48} height={48} patternUnits="userSpaceOnUse">
            <Path d="M 48 0 L 0 0 0 48" fill="none" stroke={border} strokeWidth={0.5} strokeOpacity={0.22} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}blue)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}lower)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}grid)`} />
      </Svg>
      <View className="absolute -right-8 top-32 h-52 w-40">
        <Svg width="100%" height="100%" viewBox="0 0 160 208">
          <G fill="none" stroke={accent} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.1} transform="rotate(12 100 100)">
            <Path d="M50 28h55l20 30v122H35V58Z M50 28v18h55V28 M35 58h90 M105 46l20 12 M50 46 35 58 M104 59v121" />
            <Path d="M47 98c20-12 33 15 48 0v37c-17 13-30-13-48 0Z M58 154h24 M58 162h17" />
          </G>
        </Svg>
      </View>
    </View>
  );
}
