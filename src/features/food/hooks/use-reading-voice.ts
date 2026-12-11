import { useEffect, useId, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Speech from 'expo-speech';
import { setAudioModeAsync } from 'expo-audio';
import { createVoiceController } from '../utils/voice-controller';

const voice = createVoiceController({
  stop: () => Speech.stop(),
  prepare: async () => {
    if (Platform.OS === 'ios') await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false, shouldPlayInBackground: false });
  },
  speak: (text, callbacks) => Speech.speak(text, { language: 'pt-BR', rate: 0.95, volume: 1, useApplicationAudioSession: true, ...callbacks }),
  ...(Platform.OS !== 'android' ? { pause: () => Speech.pause(), resume: () => Speech.resume() } : {}),
});
export function useReadingVoice() {
  const owner = useId();
  const state = useSyncExternalStore(voice.subscribe, voice.getSnapshot, voice.getSnapshot);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) void voice.stop(owner);
    const subscription = AppState.addEventListener('change', (status) => { if (status !== 'active') void voice.stop(owner); });
    return () => { subscription.remove(); void voice.stop(owner); };
  }, [focused, owner]);
  const owned = state.owner === owner;
  return { speaking: owned && state.status !== 'idle', paused: owned && state.status === 'paused', status: owned ? state.status : 'idle', activeText: owned ? state.text : '', error: owned ? state.error : '',
    read: (text: string) => focused ? voice.read(text, owner) : Promise.resolve(), stop: () => { void voice.stop(owner); },
    pauseOrResume: () => voice.pauseOrResume(owner), canPause: Platform.OS !== 'android' };
}
