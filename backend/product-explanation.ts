import records from '../src/features/food/data/tbca.json' with { type: 'json' };
import { brandedEvidence, numberOrNull, officialEvidence, record } from './comparison.ts';

type Dependencies = { env: (name: string) => string | undefined; fetch: typeof fetch; authenticate: (token: string) => unknown; consumeQuota: (id: string) => boolean | Promise<boolean> };
class ProductError extends Error { status: number; constructor(message: string, status: number) { super(message); this.status = status; } }
export const productInstructions = `Você explica dados nutricionais em português do Brasil, de forma curta e acessível.
Use exclusivamente a evidência recebida. O cálculo proporcional já foi feito pelo sistema.
Retorne JSON com duas strings: summary e attention, no máximo duas frases curtas por campo.
Use "este produto" ou "esta referência". Não escreva algarismos, quantidades, nomes de produtos ou outros alimentos; a tela já mostra os valores e as fontes.
Não invente nutrientes, ingredientes, benefícios, restrições ou fontes. Null significa dado ausente, nunca zero.
Não classifique valores como altos, baixos, saudáveis ou inadequados; não há limiares de classificação nesta tarefa.
Explique que os dados se referem à quantidade informada e podem ser incompletos.
Não prescreva dieta, porção, tratamento ou orientação individual. Não avalie alergias, doenças ou adequação do consumo.
Não proponha substituições. Uma referência genérica da TBCA não é o rótulo de uma marca.
summary: ajude a entender os nutrientes presentes na evidência sem repetir números.
attention: lembre as limitações e a necessidade de conferir a embalagem ou o preparo.`;

export function makeProductHandler(deps: Dependencies) {
  return async (request: Request): Promise<Response> => {
    const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    try {
      if (request.method !== 'POST') throw new ProductError('Método não permitido.', 405);
      const token = /^Bearer ([A-Za-z0-9_-]{1,512})$/.exec(request.headers.get('Authorization') ?? '')?.[1];
      const user = record(token ? await deps.authenticate(token) : null);
      if (typeof user.id !== 'string') throw new ProductError('Entre na sua conta para pedir a explicação.', 401);
      const text = await request.text();
      if (new TextEncoder().encode(text).length > 2048) throw new ProductError('Consulta muito grande.', 413);
      let body: Record<string, unknown>;
      try { body = record(JSON.parse(text)); } catch { throw new ProductError('Dados inválidos.', 400); }
      if (typeof body.code !== 'string' || !/^(\d{8,14}|tbca:BRC\d{4,6}[A-Z])$/.test(body.code) || typeof body.amount !== 'number' || !Number.isFinite(body.amount) || body.amount <= 0 || body.amount > 10000 || Math.abs(body.amount * 100 - Math.round(body.amount * 100)) > 0.000001 || !['g', 'ml'].includes(body.base as string)) throw new ProductError('Confira o produto, a quantidade e a unidade.', 400);
      const key = deps.env('GEMINI_API_KEY');
      if (!key) throw new ProductError('A explicação com Gemini ainda não foi ativada no servidor. Você pode ouvir os dados sem IA.', 503);
      const code = body.code, amount = body.amount;
      let food; let salt: number | null = null; let sodium: number | null = null; let sodiumAdded: number | null = null; let addedSugar: number | null = null; let addedSalt: number | null = null;
      if (code.startsWith('tbca:')) {
        const [, id] = code.split(':');
        const row = records.find((value) => value.foodCode === id);
        if (!row) throw new ProductError('Referência da TBCA não encontrada.', 404);
        if (row.qualityHold) throw new ProductError('Esta ficha está em revisão e não pode ser explicada pela IA.', 422);
        food = officialEvidence(record(row), code); sodium = numberOrNull(row.sodium); sodiumAdded = null; addedSugar = numberOrNull(row.addedSugar); addedSalt = numberOrNull(row.addedSalt);
      } else {
        const response = await deps.fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`, { signal: AbortSignal.timeout(15000) });
        if (response.status === 404) throw new ProductError('Este produto não está cadastrado na fonte.', 404);
        if (response.status === 429) throw new ProductError('A fonte está recebendo muitas consultas. Aguarde e tente novamente.', 429);
        if (!response.ok) throw new ProductError('Não foi possível consultar a fonte agora.', 502);
        const payload = record(await response.json());
        if (payload.status === 0) throw new ProductError('Este produto não está cadastrado na fonte.', 404);
        try { food = brandedEvidence(payload.product, code); } catch { throw new ProductError('Não há dados suficientes para explicar este produto.', 422); }
        salt = numberOrNull(record(record(payload.product).nutriments).salt_100g);
      }
      if (food.base !== body.base) throw new ProductError('A unidade da fonte mudou. Atualize os dados do produto antes de explicar.', 409);
      const scale = (value: number | null) => value === null ? null : value * amount / 100;
      const nutrients = { kcal: scale(food.kcal), sugars: scale(food.sugars), saturated: scale(food.saturated), fiber: scale(food.fiber), protein: scale(food.protein), salt: scale(salt), sodium: scale(sodium), sodiumAdded: scale(sodiumAdded), addedSugar: scale(addedSugar), addedSalt: scale(addedSalt) };
      const evidence = { code, source: food.source, reference: food.reference, amount, base: food.base, nutrients };
      if (!await deps.consumeQuota(user.id)) throw new ProductError('O limite diário de explicações foi atingido. Os dados continuam disponíveis.', 429);
      const model = deps.env('GEMINI_MODEL') || 'gemini-3.1-flash-lite';
      if (!/^[a-zA-Z0-9.-]{1,100}$/.test(model)) throw new ProductError('Confira o modelo Gemini configurado no servidor.', 503);
      const { code: _code, reference: _reference, ...modelEvidence } = evidence;
      const response = await deps.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: productInstructions }] }, contents: [{ role: 'user', parts: [{ text: JSON.stringify(modelEvidence) }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 1400 } }),
        signal: AbortSignal.timeout(40000),
      });
      if (!response.ok) throw new ProductError(response.status === 429 ? 'O limite do Gemini foi atingido. Tente novamente mais tarde ou ouça os dados sem IA.' : 'O Gemini não respondeu. Confira a chave e o modelo configurados no servidor.', response.status === 429 ? 429 : 502);
      const payload = record(await response.json());
      const candidate = record(Array.isArray(payload.candidates) ? payload.candidates[0] : null);
      if (candidate.finishReason !== 'STOP' || record(payload.promptFeedback).blockReason) throw new ProductError('A IA não concluiu uma explicação válida. Os dados permanecem disponíveis.', 502);
      const parts = record(candidate.content).parts;
      const output = (Array.isArray(parts) ? parts : []).filter((value) => record(value).thought !== true).map((value) => typeof record(value).text === 'string' ? record(value).text : '').join('');
      let explanation: Record<string, unknown>;
      try { explanation = record(JSON.parse(output)); } catch { throw new ProductError('A IA retornou uma explicação incompleta.', 502); }
      if (Object.keys(explanation).length !== 2 || ['summary', 'attention'].some((field) => typeof explanation[field] !== 'string' || !(explanation[field] as string).trim() || (explanation[field] as string).length > 1200 || /\d/.test(explanation[field] as string))) throw new ProductError('A IA retornou uma explicação fora do formato esperado.', 502);
      return reply({ explanation, evidence, provider: 'Google Gemini', model, generatedAt: new Date().toISOString() });
    } catch (e) { return reply({ error: e instanceof ProductError ? e.message : 'Não consegui concluir a explicação. Você ainda pode ler ou ouvir os dados da tabela.' }, e instanceof ProductError ? e.status : 502); }
  };
}
