export interface Food {
  code: string;
  name: string;
  brand: string;
  quantity: string;
  categories: string[];
  category: string | null;
  base: 'g' | 'ml';
  grade: string | null;
  kcal: number | null;
  sugars: number | null;
  saturated: number | null;
  salt: number | null;
  protein: number | null;
  fiber: number | null;
  fetchedAt: string;
  source?: 'tbca' | 'ibge';
  official?: OfficialReference;
}

export interface OfficialReference {
  foodCode: string | number;
  preparationCode: string | number;
  preparation: string;
  reference: string;
  description: string;
  sodium: number | null;
  sodiumAdded: number | null;
  addedSugar?: number | null;
  addedSalt?: number | null;
  qualityHold?: boolean;
  statuses?: Record<string, string>;
}

export interface OfficialRecord {
  foodCode: string | number;
  name: string;
  preparationCode: string | number;
  preparation: string;
  reference: string;
  description: string;
  kcal: number | null;
  protein: number | null;
  fiber: number | null;
  saturated: number | null;
  sugars: number | null;
  sodium: number | null;
  sodiumAdded: number | null;
  addedSugar?: number | null;
  addedSalt?: number | null;
  qualityHold?: boolean;
  statuses?: Record<string, string>;
}

export type OfficialCriterion = 'fiber' | 'kcal' | 'saturated';

export interface FoodState {
  foods: Record<string, Food>;
  history: string[];
  saved: string[];
  comparison: string[];
  alternatives: Record<string, Food[]>;
  record: (food: Food) => void;
  save: (code: string) => void;
  unsave: (code: string) => void;
  compare: (code: string) => void;
  clearComparison: () => void;
  cacheAlternatives: (code: string, foods: Food[]) => void;
}
