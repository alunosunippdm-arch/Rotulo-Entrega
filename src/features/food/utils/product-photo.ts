import { offJSON } from './off-transport';
export function productPhotoURL(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'images.openfoodfacts.org' || url.username || url.password || url.port || !url.pathname.startsWith('/images/products/')) return null;
    return url.href;
  } catch { return null; }
}

export async function fetchProductPhoto(code: string, signal?: AbortSignal): Promise<string | null> {
  if (!/^\d{8,14}$/.test(code) || signal?.aborted) return null;
  try {
    const data = await offJSON(`https://world.openfoodfacts.org/api/v2/product/${code}`, signal);
    const product = data.product;
    if (!product || typeof product !== 'object' || !('code' in product) || String(product.code) !== code || !('image_front_small_url' in product)) return null;
    return productPhotoURL(product.image_front_small_url);
  } catch { return null; }
}
