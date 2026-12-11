import { Surface } from 'heroui-native';
import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

type CardProps = {
  children: ReactNode;
  list?: boolean;
  glass?: boolean;
  media?: ReactNode;
};

export function Card({ children, list, media, glass = false }: CardProps) {
  if (list) {
    const items = Children.toArray(children).filter(Boolean);
    return (
      <Surface className="rounded-2xl px-4 overflow-hidden">
        {items.map((child, i) => (
          <View key={i}>
            {i > 0 ? <View className="h-px bg-border" /> : null}
            {child}
          </View>
        ))}
      </Surface>
    );
  }
  if (media) {
    return (
      <Surface className="rounded-2xl overflow-hidden">
        {media}
        <View className="p-4 gap-3">{children}</View>
      </Surface>
    );
  }
  return <Surface className={glass ? 'rounded-3xl border border-border/70 bg-surface/80 p-5 gap-3 overflow-hidden' : 'rounded-2xl p-4 gap-3'}>{children}</Surface>;
}
