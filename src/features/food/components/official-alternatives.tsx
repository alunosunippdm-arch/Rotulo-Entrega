import { Text, View } from 'react-native';
import { Card } from '@/components/card';
import { Segmented } from '@/components/segmented';
import { ReadingControls } from './reading-controls';
import { FoodRow } from './food-row';
import type { Food, OfficialCriterion } from '../types/food';
import { useOfficialAlternatives } from '../hooks/use-official-alternatives';
import { officialAlternativesEmptyMessage } from '../utils/official-foods';
import { formatNutrient } from '../utils/food-api';

const labels: Record<OfficialCriterion, string> = {
  fiber: 'Mais fibras',
  kcal: 'Menos calorias',
  saturated: 'Menos gorduras saturadas',
};

function comparisonText(food: Food, candidate: Food, criterion: OfficialCriterion): string {
  const unit = criterion === 'kcal' ? 'kcal' : 'g';
  return `${labels[criterion]}: ${formatNutrient(candidate[criterion])} ${unit}, em vez de ${formatNutrient(food[criterion])} ${unit}, por 100 g.`;
}

function spokenComparison(food: Food, candidate: Food, criterion: OfficialCriterion): string {
  const unit = criterion === 'kcal' ? 'quilocalorias' : 'gramas';
  return `Uma opção para comparar com ${food.name}: ${candidate.name}. ${labels[criterion]} neste critério: ${formatNutrient(candidate[criterion])} ${unit}, em vez de ${formatNutrient(food[criterion])} ${unit}, por 100 gramas. Fonte: TBCA. A diferença se refere ao critério escolhido e não significa que todos os nutrientes sejam melhores. Confira os ingredientes e o preparo de cada opção.`;
}

export function OfficialAlternatives({ food }: { food: Food }) {
  const { criterion, changeCriterion, candidates, openFood, referenceFood } = useOfficialAlternatives(food);
  const emptyMessage = officialAlternativesEmptyMessage(referenceFood, criterion);

  return <View className="gap-4">
    <Text className="text-sm leading-relaxed text-muted">Escolha o que quer comparar. As opções usam a mesma família de alimento e um preparo compatível.</Text>
    <Segmented values={['fiber', 'kcal', 'saturated']} labels={['Mais fibras', 'Menos kcal', 'Menos saturadas']} value={criterion} onChange={changeCriterion} />
    {candidates.length ? <Card list>
      {candidates.map((candidate) => <View key={candidate.code} className="gap-1">
        <FoodRow food={candidate} onPress={() => openFood(candidate)} />
        <Text className="pb-3 text-sm text-accent">{comparisonText(referenceFood, candidate, criterion)}</Text>
        <ReadingControls context={candidate.name} text={spokenComparison(referenceFood, candidate, criterion)} />
      </View>)}
    </Card> : <View className="gap-3">
      <Text className="text-sm leading-relaxed text-muted">{emptyMessage}</Text>
      <ReadingControls label="Ouvir explicação" context="Resultado da busca de alternativas" text={emptyMessage} />
    </View>}
    <Text className="text-xs leading-relaxed text-muted">Seleção do Rótulo com dados da TBCA. A diferença vale para o critério escolhido. Os demais nutrientes podem variar; confira o preparo e os ingredientes.</Text>
  </View>;
}
