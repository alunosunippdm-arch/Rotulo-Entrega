import { View } from 'react-native';
import { useThemeColor } from 'heroui-native';
import Svg, { Path } from 'react-native-svg';

export function LabelSeal() {
  const accent = useThemeColor('accent');
  return <View className="size-6" accessibilityLabel="Dados encontrados"><Svg width={24} height={24} viewBox="0 0 32 32"><Path d="M 5 17 L 13 25 L 28 7" fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
}
