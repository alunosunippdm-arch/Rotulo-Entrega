import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { useThemeColor } from 'heroui-native';

export function FoodSignature() {
  const ink = useThemeColor('foreground');
  const accent = useThemeColor('accent');
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="-mx-5 h-44 overflow-hidden">
      <View className="absolute -left-4 top-5 h-40 w-36">
        <Svg width="100%" height="100%" viewBox="0 0 144 160">
          <G fill="none" stroke={ink} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" opacity={0.2}>
            <Path d="M69 40C53 35 43 47 42 62C41 80 29 89 22 105C12 129 28 149 52 151C79 154 106 143 107 119C108 99 91 85 85 70C80 57 85 44 69 40Z" />
            <Path d="M66 40C65 29 69 20 76 14 M68 30C76 14 94 14 103 18C99 32 84 37 68 30Z M70 29C80 25 89 22 99 20" />
            <Path d="M39 102C30 115 32 130 43 137 M61 143C66 145 71 144 75 142" />
          </G>
        </Svg>
      </View>
      <View className="absolute -right-3 bottom-6 h-16 w-24">
        <Svg width="100%" height="100%" viewBox="0 0 96 64">
          <G fill="none" stroke={accent} opacity={0.14}>
            <Path d="M4 15V7h12 M80 7h12v8 M4 49v8h12 M80 57h12v-8" strokeWidth={1.2} />
            <Path d="M15 17v30 M22 17v30 M34 17v30 M41 17v30 M51 17v30 M63 17v30 M74 17v30 M82 17v30" strokeWidth={2} />
            <Path d="M27 17v30 M46 17v30 M58 17v30 M68 17v30" strokeWidth={1} />
          </G>
        </Svg>
      </View>
    </View>
  );
}
