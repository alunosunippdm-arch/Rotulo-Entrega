import { offJSON } from './off-transport';
import { productPhotoURL } from './product-photo';
export function usablePhotoSize(width: number, height: number): boolean {
  return Number.isFinite(width) && Number.isFinite(height) && width >= 96 && height >= 96 && Math.max(width, height) >= 180;
}
export async function fetchDisplayPhoto(code: string, signal?: AbortSignal): Promise<string | null> {
  if (!/^\d{8,14}$/.test(code) || signal?.aborted) return null;
  try {
    const data = await offJSON(`https://world.openfoodfacts.org/api/v2/product/${code}`, signal);
    const product = data.product;
    if (!product || typeof product !== 'object' || !('code' in product) || String(product.code) !== code) return null;
    return productPhotoURL('image_front_url' in product ? product.image_front_url : null) ?? productPhotoURL('image_front_small_url' in product ? product.image_front_small_url : null);
  } catch { return null; }
}
