import catalog from '../data/food-photos.json';
import type { Food } from '../types/food';

export interface FoodPhoto {
  id: string;
  label: string;
  file: string;
  downloadURL: string;
  sourceURL: string;
  author: string;
  license: string;
  licenseURL: string;
  changes: string;
  kind?: string;
  sourceTitle?: string;
  foods: { code: string; name: string }[];
}
export const foodPhotos = catalog.photos;
const byFoodCode = new Map(catalog.photos.flatMap((photo) => photo.foods.map((food) => [`tbca:${food.code}`, photo] as const)));

export function localFoodPhoto(food: Pick<Food, 'code' | 'source'>): FoodPhoto | undefined {
  if (food.source !== 'tbca') return undefined;
  return byFoodCode.get(`tbca:${food.code}`) ?? byFoodCode.get(food.code as `tbca:${string}`);
}
