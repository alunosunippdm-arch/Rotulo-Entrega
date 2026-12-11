import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import { Button } from 'heroui-native';
import { useReadingVoice } from '../hooks/use-reading-voice';

export function ReadingControls({ text, label = 'Ouvir sugestão', context }: { text: string; label?: string; context?: string }) {
  const voice = useReadingVoice();
  const stop = useRef(voice.stop); stop.current = voice.stop;
  useEffect(() => () => stop.current(), [text]);
  const active = voice.activeText === text && voice.speaking;
  return <View className="gap-3">
    <Button isDisabled={active && voice.status === 'loading'} accessibilityLabel={`${active ? 'Repetir desde o início' : label}${context ? `: ${context}` : ''}`} onPress={() => void voice.read(text)}>{active ? 'Repetir desde o início' : label}</Button>
    {active ? <>
      <Text accessibilityLiveRegion="polite" className="text-sm text-muted">{voice.status === 'loading' ? 'Preparando áudio…' : voice.paused ? 'Áudio pausado' : 'Lendo as informações acima'}</Text>
      <View className="flex-row flex-wrap gap-3">
        {voice.canPause && voice.status !== 'loading' ? <Button variant="outline" onPress={() => void voice.pauseOrResume()}>{voice.paused ? 'Continuar áudio' : 'Pausar áudio'}</Button> : null}
        <Button variant="outline" onPress={voice.stop}>Parar áudio</Button>
      </View>
    </> : null}
    {voice.activeText === text && voice.error ? <Text accessibilityRole="alert" className="text-sm text-danger">{voice.error}</Text> : null}
  </View>;
}
