import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useIsFocused, router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { isDevice } from 'expo-device';

export function useScannerScreen(onCode?: (code: string) => void) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const locked = useRef(false);
  const focused = useIsFocused();

  useEffect(() => {
    let active = true;
    async function checkCamera() {
      try {
        if (Platform.OS !== 'web') {
          if (!isDevice && active) setCameraError('O simulador não tem câmera. Use um celular real para escanear ou digite o código abaixo.');
          return;
        }
        if (!globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          if (active) setCameraError('A câmera do navegador precisa de localhost ou HTTPS. Abra o app nesse endereço ou digite o código de barras.');
          return;
        }
        const available = await CameraView.isAvailableAsync();
        if (!available && active) setCameraError('Nenhuma câmera foi encontrada neste computador. Conecte uma câmera ou digite o código de barras.');
      } catch {
        if (active) setCameraError('Não foi possível acessar a câmera. Verifique as permissões do navegador e se outro aplicativo está usando a câmera.');
      } finally {
        if (active) setChecking(false);
      }
    }
    void checkCamera();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!focused) return;
    locked.current = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void getPermission().then((result) => {
        if (result.granted && (Platform.OS === 'web' || isDevice)) setCameraError(null);
      }).catch(() => setCameraError('Não foi possível verificar a permissão. Você pode consultar pelo código.'));
    });
    return () => subscription.remove();
  }, [focused, getPermission]);

  function scanned({ data }: { data: string }) {
    if (locked.current || !focused || !/^\d{8,14}$/.test(data)) return;
    locked.current = true;
    if (onCode) onCode(data);
    else router.replace({ pathname: '/product', params: { code: data } });
  }

  async function allowCamera() {
    if (requesting) return;
    setRequesting(true);
    try {
      if (permission?.canAskAgain === false) {
        if (Platform.OS === 'web') {
          setCameraError('A câmera foi bloqueada no navegador. Nas permissões deste site, permita o uso da câmera e recarregue a página. Você também pode digitar o código.');
          return;
        }
        await Linking.openSettings();
        return;
      }
      const result = await requestPermission();
      if (result.granted && (Platform.OS === 'web' || isDevice)) {
        setCameraError(null);
        return;
      }
      if (!result.granted) setCameraError('A permissão da câmera não foi concedida. Você pode permitir o acesso ou consultar digitando o código.');
    } catch {
      setCameraError('Não foi possível abrir a câmera. Verifique a permissão, feche outros aplicativos que usam a câmera ou digite o código.');
    } finally {
      setRequesting(false);
    }
  }

  function onCameraError() {
    setCameraError('A câmera não conseguiu iniciar. Feche outros aplicativos que usam a câmera e verifique as permissões. No simulador, use a consulta por código.');
  }

  return { permission, allowCamera, scanned, focused, cameraError, onCameraError, checking, requesting, resetScanner: () => { locked.current = false; } };
}
