const imageHosts = new Set(['thumb.wikimedia.org', 'upload.wikimedia.org', 'www.publicdomainpictures.net']);
const maximumBytes = 5 * 1024 * 1024;

export function allowedPhotoURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && imageHosts.has(url.hostname) && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

export function jpegDimensions(bytes) {
  if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) {
    throw new Error('O arquivo recebido não é uma fotografia JPEG completa.');
  }
  let offset = 2;
  while (offset + 8 < bytes.length) {
    if (bytes[offset++] !== 0xff) throw new Error('Estrutura JPEG inválida.');
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd7) continue;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) throw new Error('Fotografia incompleta.');
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      if (width < 128 || height < 128 || width > 4096 || height > 4096) {
        throw new Error('A resolução da fotografia está fora do intervalo permitido.');
      }
      return { width, height };
    }
    offset += length;
  }
  throw new Error('Não foi possível confirmar a resolução da fotografia.');
}

export async function downloadFoodPhoto(url, fetcher = fetch) {
  let current = url;
  const signal = AbortSignal.timeout(25000);
  for (let redirect = 0; redirect < 4; redirect++) {
    if (!allowedPhotoURL(current)) throw new Error('Endereço de fotografia não permitido.');
    const response = await fetcher(current, {
      redirect: 'manual',
      signal,
      headers: { 'User-Agent': 'Rotulo-TCC/1.0 (academic food photo importer)', Accept: 'image/jpeg' },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location) throw new Error('Redirecionamento de fotografia sem destino.');
      current = new URL(location, current).href;
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`A fonte respondeu HTTP ${response.status}. Tente executar o instalador novamente mais tarde.`);
    }
    if (!/^image\/jpe?g(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel();
      throw new Error('A fonte retornou uma página em vez da fotografia.');
    }
    if (Number(response.headers.get('content-length')) > maximumBytes) {
      await response.body?.cancel();
      throw new Error('A fotografia excede o tamanho permitido.');
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('A fotografia retornou sem conteúdo.');
    let length = 0;
    const chunks = [];
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        length += chunk.value.byteLength;
        if (length > maximumBytes) throw new Error('A fotografia excede o tamanho permitido.');
        chunks.push(chunk.value);
      }
    } catch (error) {
      await reader.cancel();
      throw error;
    } finally {
      reader.releaseLock();
    }
    const bytes = Buffer.concat(chunks, length);
    jpegDimensions(bytes);
    return bytes;
  }
  throw new Error('A fonte redirecionou a fotografia muitas vezes.');
}
