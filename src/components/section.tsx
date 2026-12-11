import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type SectionProps = {
  title?: string;
  children: ReactNode;
};

export function Section({ title, children }: SectionProps) {
  return (
    <View className="gap-3">
      {title ? (
        <Text className="text-base font-semibold tracking-tight text-foreground">{title}</Text>
      ) : null}
      {children}
    </View>
  );
}
