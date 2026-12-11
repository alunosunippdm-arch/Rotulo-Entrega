import { Linking, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { officialSourceURL } from '@/features/food/utils/official-foods';

export default function AboutScreen() {
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <Pressable className="min-h-12 justify-center self-start" onPress={() => router.back()}><Text className="text-base font-semibold text-accent">‹ Voltar</Text></Pressable>
    <View className="gap-2"><Text className="text-3xl font-bold text-foreground">De onde vêm os dados</Text><Text className="text-base leading-relaxed text-muted">Duas fontes diferentes, identificadas em cada consulta.</Text></View>
    <Section title="Tabela Brasileira de Composição de Alimentos">
      <Text className="text-base leading-relaxed text-foreground">A consulta por nome usa 5.828 fichas coletadas na TBCA, na base Composição de Alimentos em Medidas Caseiras. A coleta foi realizada em novembro de 2026 e pode ser consultada sem internet. A data da coleta não é a data da análise de cada alimento.</Text>
      <Text className="text-base leading-relaxed text-foreground">Os valores são por 100 g, inclusive para líquidos. O código TBCA, a descrição do alimento e o endereço da ficha são preservados. Confira ingredientes e preparo. Uma referência não substitui automaticamente os dados de uma embalagem.</Text>
      <Text className="text-base leading-relaxed text-foreground">Sódio aparece em mg e açúcar adicionado em g. Açúcar adicionado não equivale a açúcares totais. Traços e dados ausentes não viram zero. Fichas com inconsistências ficam em revisão e não participam das sugestões. Outras 49 fichas da listagem ficaram pendentes e não foram incorporadas à busca.</Text>
      <Button variant="outline" onPress={() => { pressHaptic(); void Linking.openURL(officialSourceURL); }}>Conhecer a TBCA</Button>
    </Section>
    <Section title="Embalagens e códigos de barras">
      <Text className="text-base leading-relaxed text-foreground">Os códigos de barras consultam o Open Food Facts, base colaborativa internacional sob licença Open Database License (ODbL). Esses dados não são oficiais do governo e podem estar incompletos ou desatualizados. Nunca substituímos os dados de uma marca pelos de um alimento genérico da TBCA.</Text>
      <Text className="text-base leading-relaxed text-foreground">As fotos dos favoritos vêm dos contribuidores do Open Food Facts, sob licença Creative Commons Atribuição-CompartilhaIgual (CC BY-SA). São exibidas sem alterações para identificar a embalagem. Fotografias podem estar ausentes ou incorretas. Alimentos genéricos da TBCA usam um ícone, sem foto de marca associada.</Text>
      <Button variant="secondary" onPress={() => { pressHaptic(); void Linking.openURL('https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/license-be-on-the-legal-side/'); }}>Licenças das fotos e dos dados</Button>
      <Button variant="outline" onPress={() => { pressHaptic(); void Linking.openURL('https://world.openfoodfacts.org'); }}>Conhecer o Open Food Facts</Button>
    </Section>
    <Section title="Como surgem as alternativas">
      <Text className="text-base leading-relaxed text-foreground">Na TBCA, você escolhe mais fibras, menos calorias ou menos gorduras saturadas. O filtro mostra até três opções com melhora no critério escolhido, na mesma família e no grupo de preparo mapeado. O mapeamento cobre alguns arrozes, feijões, leites UHT e pães de forma. Sem grupo compatível ou nutriente informado, nenhuma troca é sugerida.</Text>
      <Text className="text-base leading-relaxed text-foreground">Esse filtro é do app, não uma recomendação da TBCA. Para marcas, buscamos até 24 rótulos da categoria específica e mostramos até três com melhora no critério escolhido e a mesma base. Não cobrimos todo o mercado nem garantimos disponibilidade local. Sem dados suficientes, não indicamos uma troca.</Text>
    </Section>
    <Section title="Comparação justa">
      <Text className="text-base leading-relaxed text-foreground">Não comparamos diretamente 100 g com 100 ml. Mesmo com a mesma medida, confira fonte, família e preparo. Menos calorias não significa mais saudável: fibras, proteínas, açúcares, gorduras e suas necessidades também importam.</Text>
      <Text className="text-base leading-relaxed text-foreground">O Nutri-Score vai de A a E. Apenas reproduzimos a nota informada pelo Open Food Facts; não calculamos essa nota nem a atribuímos aos alimentos da TBCA.</Text>
    </Section>
    <Section title="Seus dados">
      <Text className="text-base leading-relaxed text-foreground">O acesso exige uma conta. E-mail e senha são enviados ao nosso backend para cadastro e autenticação; o banco guarda um hash da senha, nunca a senha original. Não há verificação de e-mail nem recuperação de senha nesta versão.</Text>
      <Text className="text-base leading-relaxed text-foreground">Favoritos, consultas recentes e o par atual da comparação são guardados no servidor por conta, com uma cópia local e alterações pendentes neste aparelho. Ao sair, as escolhas deixam de aparecer; a cópia permanece separada para quando a mesma conta entrar novamente. A sincronização exige conexão. Não registramos consumo diário nem sincronizamos explicações de IA.</Text>
      <Text className="text-base leading-relaxed text-foreground">A pesquisa na tabela incluída da TBCA acontece no aparelho. Ao consultar um código ou pesquisar em “Rótulos de marcas”, o texto é enviado ao Open Food Facts. A câmera lê códigos; não gravamos imagens nem áudio.</Text>
      <Text className="text-base leading-relaxed text-foreground">As explicações de alimentos e comparações usam Google Gemini. Essas funções opcionais recebem dados nutricionais pelo backend. E-mail, senha e histórico do perfil não são enviados aos modelos. Os cálculos de quantidade, filtros de alternativas e a leitura em voz alta não usam IA generativa.</Text>
    </Section>
    <Text className="text-sm leading-relaxed text-muted">Confira ingredientes e alérgenos na embalagem. As sugestões não consideram alergias ou condições de saúde individuais. O Rótulo não é um dispositivo médico e não diagnostica, trata, cura ou previne doenças. Para orientação individual, procure um nutricionista ou outro profissional habilitado.</Text>
  </ScrollView>;
}
