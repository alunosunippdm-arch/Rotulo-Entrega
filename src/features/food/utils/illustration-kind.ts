import type { Food } from '../types/food';

export type IllustrationKind = 'rice' | 'beans' | 'bread' | 'milk' | 'cheese' | 'meat' | 'poultry' | 'fish' | 'vegetables' | 'banana' | 'fruit' | 'beverage' | 'cake' | 'biscuit' | 'oil' | 'meal' | 'package';

export function illustrationKind(food: Pick<Food, 'name' | 'base' | 'categories'>): IllustrationKind {
  const name = food.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const categories = food.categories.join(' ').toLowerCase();
  if (/^(azeite|oleo)\b/.test(name)) return 'oil';
  if (/^(leite|iogurte|yogurt)\b/.test(name)) return 'milk';
  if (/^(bebida|suco|refresco|refrigerante|cha|cafe|vitamina|agua|cerveja|vinho)\b/.test(name) || food.base === 'ml') return 'beverage';
  if (/^(bolo|torta|cake)\b/.test(name)) return 'cake';
  if (/^(biscoito|bolacha|cookie|cracker)\b/.test(name) || /:biscuits\b|:cookies\b/.test(categories)) return 'biscuit';
  if (/^(pao|bread|torrada)\b/.test(name) || /:breads\b/.test(categories)) return 'bread';
  if (/^(snack|salgadinho|chips)\b/.test(name)) return 'package';
  if (/^arroz\b/.test(name) || /:rices\b|:rice\b/.test(categories)) return 'rice';
  if (/^(feijao|lentilha|grao.de.bico|ervilha|soja)\b/.test(name) || /:legumes\b|:pulses\b/.test(categories)) return 'beans';
  if (/^(queijo|requeijao|ricota)\b/.test(name) || /:cheeses\b/.test(categories)) return 'cheese';
  if (/^(frango|galinha|peru|pato)\b/.test(name) || /^carne,?\s*(frango|galinha|peru|pato)\b/.test(name)) return 'poultry';
  if (/^(peixe|salmao|sardinha|atum|tilapia|bacalhau|pescada|merluza)\b/.test(name) || /:fishes\b|:fish\b/.test(categories)) return 'fish';
  if (/^(carne|bife|costela|lombo|linguica|salsicha|presunto)\b/.test(name) || /:meats\b/.test(categories)) return 'meat';
  if (/^banana\b/.test(name)) return 'banana';
  if (/^(abacate|abacaxi|acerola|ameixa|caju|caqui|coco|fruta|goiaba|kiwi|laranja|limao|maca|mamao|manga|maracuja|melancia|melao|morango|pera|pessego|tangerina|uva)\b/.test(name) || /:fruits\b|:fresh-fruits\b/.test(categories)) return 'fruit';
  if (/^(abobora|abobrinha|acelga|agriao|alface|alho|batata|berinjela|beterraba|brocolis|cebola|cenoura|chuchu|couve|espinafre|inhame|mandioca|pepino|pimentao|quiabo|rabanete|repolho|rucula|tomate|vegetal|vagem)\b/.test(name) || /:vegetables\b/.test(categories)) return 'vegetables';
  if (/^(lasanha|macarrao|massa|risoto|sopa|salada|refeicao|prato|pizza|canelone)\b/.test(name)) return 'meal';
  return 'package';
}
