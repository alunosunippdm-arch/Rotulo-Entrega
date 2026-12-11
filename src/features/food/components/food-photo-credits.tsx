import { useState } from 'react';
import { Linking, Modal, ScrollView, Text, View } from 'react-native';
import { Button } from 'heroui-native';
import { Card } from '@/components/card';
import { FoodPhotoColors } from '@/constants/theme';
import { Pressable } from '@/components/pressable';
import type { FoodPhoto } from '../utils/food-photo-catalog';

export function FoodPhotoCredits({ photo, compact = false }: { photo: FoodPhoto; compact?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');

  async function openLink(url: string) {
    try {
      await Linking.openURL(url);
      setError('');
    } catch {
      setError('Não foi possível abrir o link. Confira sua conexão e tente novamente.');
    }
  }

  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${photo.kind === 'category' ? 'Foto da categoria' : 'Foto ilustrativa'} de ${photo.label}. Ver créditos: ${photo.author}, ${photo.license}.`}
      onPress={() => { setError(''); setVisible(true); }}
      hitSlop={compact ? 10 : 0}
      style={{ minHeight: compact ? 24 : 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={compact ? { color: FoodPhotoColors.caption } : undefined} numberOfLines={compact ? 1 : 2} className="text-center text-xs text-muted">{photo.kind === 'category' ? 'Foto da categoria · créditos' : 'Foto ilustrativa · créditos'}</Text>
    </Pressable>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: FoodPhotoColors.overlay }}>
        <View accessibilityViewIsModal style={{ maxHeight: '85%' }}>
          <Card>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 12 }}>
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Créditos da fotografia</Text>
            <Text className="text-base text-foreground">{photo.label}</Text>
            {photo.sourceTitle ? <Text className="text-sm text-muted">Fotografia: {photo.sourceTitle}</Text> : null}
            <Text className="text-sm leading-relaxed text-muted">{photo.author} · {photo.license}</Text>
            <Text className="text-sm leading-relaxed text-muted">{photo.kind === 'category' ? 'Esta foto representa uma categoria de alimentos e pode ter ingredientes e aparência diferentes do preparo consultado. Não mostra a amostra analisada pela TBCA. Os valores nutricionais vêm da ficha, não da imagem.' : 'Esta foto representa o alimento. Não mostra a amostra analisada pela TBCA, uma marca ou o preparo exato. Os valores nutricionais vêm da ficha consultada.'}</Text>
            <Text className="text-sm leading-relaxed text-muted">{photo.changes}</Text>
            {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
            <Button variant="outline" onPress={() => void openLink(photo.sourceURL)}>Ver fonte da fotografia</Button>
            <Button variant="outline" onPress={() => void openLink(photo.licenseURL)}>Consultar licença</Button>
          </ScrollView>
          <Button onPress={() => setVisible(false)}>Fechar</Button>
          </Card>
        </View>
      </View>
    </Modal>
  </>;
}
