export function nutrientNumber(value: number | null | undefined, digits = 2): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 'Não informado';
  if (value === 0) return '0';
  if (value < 0.001) return 'menos de 0,001';
  return value.toLocaleString('pt-BR', { maximumFractionDigits: value < 0.1 ? 3 : Math.max(2, digits) });
}
export function energyKcal(n: Record<string, unknown>): number | null {
  const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (valid(n['energy-kcal_100g'])) return n['energy-kcal_100g'];
  const kj = n['energy-kj_100g'] ?? n.energy_100g;
  return valid(kj) ? kj / 4.184 : null;
}

export function missingNutrientLabel(status?: string): string {
  return status === 'trace' ? 'Traço' : status === 'below-limit' ? 'Abaixo do limite informado' : status === 'review' ? 'Em revisão' : 'Não informado';
}
export const referenceNutrientKeys: Record<string, string> = {'Energia':'kcal','Açúcares totais':'sugars','Gorduras saturadas':'saturated','Fibras':'fiber','Proteínas':'protein','Sódio':'sodium','Açúcar adicionado':'addedSugar'};
