import { authConfig } from '@/features/auth/auth-provider';

export type Goal = 'fiber' | 'saturated' | 'sugars' | 'kcal';
export const goalLabels: Record<Goal, string> = { fiber: 'Mais fibras', saturated: 'Menos gordura saturada', sugars: 'Menos açúcares', kcal: 'Menos calorias' };
export interface AIAnalysis {
  goal: Goal;
  foods: { code: string; name: string; source: string; reference: string; base: 'g' | 'ml'; kcal: number | null; fiber: number | null; saturated: number | null; sugars: number | null }[];
  winner: string | null;
  difference: number | null;
  unit: string;
  reasons: string[];
  explanation: { summary: string; suggestion: string; attention: string };
  generatedAt: string;
}
export async function analyzeFoods(codes: [string, string], goal: Goal, token: string, signal: AbortSignal): Promise<AIAnalysis> {
  const response = await fetch(`${authConfig.url}/ai/compare`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ codes, goal }), signal,
  });
  const body = await response.json();
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Não foi possível gerar a análise. Confira sua sessão e tente novamente.');
  if (!Array.isArray(body.foods) || body.foods.length !== 2 || !body.explanation || typeof body.explanation.summary !== 'string') throw new Error('O assistente retornou uma resposta incompleta.');
  return body as AIAnalysis;
}
