# Lacunas declaradas

## 1. Registros de gestão do projeto

Não há registros formais de sprints, backlog ou atas de reunião. A divisão de tarefas foi combinada em reunião pelo WhatsApp, e a comunicação entre os integrantes ocorreu pelo mesmo aplicativo. O planejamento tomou métodos ágeis (Scrum e XP) como referência, mas eles não foram aplicados de forma formal.

## 2. Planejamento e prototipação

O trabalho começou em junho de 2026, e o protótipo foi apresentado ao professor, em pré-banca, antes da versão final. As orientações do professor nessa etapa levaram ao refinamento do aplicativo. Além da reunião de 15 de junho de 2026, não há registros datados das fases de concepção e prototipação. As imagens do protótipo estão na seção de prototipação (4.4).

## 3. Pesquisa de campo

Não foi realizada pesquisa de campo com usuários. Versões anteriores deste documento citavam resultados percentuais de um levantamento com 100 participantes. Esses resultados foram retirados, porque não há registro do instrumento de coleta nem das respostas. Os requisitos do aplicativo foram definidos pelo grupo a partir da análise do problema apresentado na fundamentação teórica e das orientações do professor.

A pesquisa de campo, com instrumento, perfil dos participantes, período de aplicação e análise, é proposta como **trabalho futuro**.

## 4. Validação com usuários

Não realizada. A avaliação do aplicativo se limitou à verificação funcional em aparelhos iPhone e Android e aos testes automatizados incluídos no repositório. Não foi medido se a ferramenta melhora a compreensão dos rótulos nem a qualidade das decisões alimentares. A avaliação de usabilidade (por exemplo, com a escala SUS) e a comparação de tarefas antes e depois do uso são propostas como **trabalho futuro**.

## 5. Itens não realizados ou não medidos

- Teste em ambiente real de compra (supermercado).
- Medição de tempo de resposta e de desempenho (RNF05).
- Avaliação de usabilidade (RNF04).
- Classificação dos alimentos pela NOVA, prevista nos critérios de aceitação e não implementada.

## 6. Limites das funcionalidades

- A listagem de alimentos por critério nutricional (menos açúcar, menos gorduras saturadas, mais fibras) é **exploratória**. Ela depende dos dados e categorias do Open Food Facts ou dos grupos de alimento e preparo mapeados na TBCA, e não foi validada com usuários. O aplicativo não faz recomendação de saúde.
- A comparação mostra a diferença de calorias e a nota do Nutri-Score quando ela existe nas bases. Quando faltam dados, as medidas são diferentes ou as categorias não coincidem, o aplicativo diz que não há vencedor confirmado. Dados ausentes aparecem como "Não informado".
- A cobertura de produtos de marca depende da base colaborativa do Open Food Facts, sujeita a cadastros incompletos. A versão entregue tem como resultado principal a leitura de informações nutricionais. A comparação e a busca de alternativas permanecem exploratórias e não demonstram o cumprimento integral da proposta inicial de sugerir substitutos saudáveis.

## 7. Uso de inteligência artificial no desenvolvimento

Foram usadas ferramentas de IA como apoio no front-end (telas, ícones e paleta de cores), no back-end (organização do banco de dados, integrações e correção de trechos com falhas) e na criação da logo. As ferramentas foram o Claude (chat) e o ChatGPT, com o Pinterest como referência visual. As decisões de projeto, as regras de negócio e a escolha das tecnologias foram do grupo.

## 8. Divergências em relação ao planejamento (documentadas)

- **Plataforma:** o planejamento previa Flutter. O aplicativo foi desenvolvido em React Native com Expo e TypeScript. O motivo da mudança está descrito na seção de tecnologias utilizadas.
- **Base de alimentos genéricos:** o protótipo usava dados do IBGE. A versão final usa a Tabela Brasileira de Composição de Alimentos (TBCA).
- **Papel da inteligência artificial:** na versão final, a leitura é feita pelo código de barras, e o Gemini apenas escreve a explicação a partir dos dados das bases. A mudança em relação ao planejamento inicial, com os modelos de linguagem testados no protótipo, está descrita na seção sobre inteligência artificial.

## Trabalhos futuros relacionados

1. Pesquisa de campo com usuários, com instrumento e análise documentados.
2. Validação de usabilidade e de desempenho com usuários e em ambiente real.
3. Inferência de categoria para produtos de marca com cadastro incompleto.
4. Avaliação das respostas da IA com produtos de referência, registrando inconsistências.

## Limites da verificação das explicações

O servidor verifica o formato da resposta, a presença de algarismos e os sinais de bloqueio ou interrupção do provedor. Esses controles não analisam integralmente a correção semântica de cada afirmação. Não foi realizada uma avaliação sistemática das explicações com especialistas ou produtos de referência.

A revisão de 11 de dezembro de 2026 executou os 131 testes automatizados sem falhas. As respostas do Gemini e das fontes externas utilizadas nos testes são simuladas. Essa execução não representa uma auditoria completa de segurança, uma avaliação clínica ou uma avaliação de usabilidade.
