import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useThemeColor } from 'heroui-native';

type SegmentedProps<T extends string> = {
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: readonly string[];
};

export function Segmented<T extends string>({ values, value, onChange, labels }: SegmentedProps<T>) {
  const accent = useThemeColor('accent');
  const selectedIndex = Math.max(0, values.indexOf(value));
  return (
    <SegmentedControl
      values={(labels ?? values) as string[]}
      selectedIndex={selectedIndex}
      tintColor={accent}
      onChange={(e) => {
        const i = e.nativeEvent.selectedSegmentIndex;
        if (values[i] !== undefined) onChange(values[i]);
      }}
    />
  );
}
