# Rótulo

Você já ficou parado no corredor do mercado, com um pacote na mão, tentando entender o que está escrito no rótulo? A gente também. O Rótulo nasceu dessa cena.

É um app de celular que lê o código de barras de um produto e mostra as informações nutricionais de um jeito que dá para entender em segundos, com ajuste por porção, narração por voz e uma explicação em linguagem simples.

Projeto de TCC do curso de Sistemas de Informação da UNIP, 2026.

## O que o app faz

- **Lê o código de barras** pela câmera e busca o produto no Open Food Facts. Se a câmera não ajudar, dá para digitar o código ou buscar pelo nome.
- **Tem uma base brasileira embutida.** Os alimentos do dia a dia (arroz, feijão, frutas...) vêm da TBCA, a Tabela Brasileira de Composição de Alimentos da USP, e funcionam sem internet.
- **Ajusta os valores pela porção** que você vai consumir (em gramas ou mililitros).
- **Lê em voz alta** a ficha do alimento.
- **Guarda favoritos e histórico** numa conta, e sincroniza entre aparelhos.
- **Explica em linguagem simples**, com ajuda de IA, as informações do produto.

### O que o app não é

O Rótulo tem como função principal consultar e apresentar informações nutricionais. A comparação lado a lado e a busca de alternativas permanecem como recursos exploratórios. Elas dependem da disponibilidade dos nutrientes, da base de medida e das categorias e preparos cadastrados na TBCA ou no Open Food Facts. A tela apresenta diferenças de calorias e, quando disponível e comparável, de Nutri-Score. Isso não comprova que um alimento seja mais saudável nem atende integralmente à proposta inicial de recomendar substitutos. Esses recursos não foram validados com usuários.

> O app é informativo e não substitui a orientação de nutricionista ou médico.

### Uma regra que a gente levou a sério

Dado que não existe aparece como **"Não informado"**, nunca como zero. Zero é uma informação, e inventar zero seria mentir sobre o alimento.

Os valores nutricionais vêm da TBCA ou do Open Food Facts, e os cálculos são feitos pelo sistema. O Google Gemini escreve a explicação a partir desses dados. O servidor rejeita respostas com algarismos, fora do formato esperado, bloqueadas ou interrompidas. Esses controles não verificam integralmente o significado do texto e não eliminam a possibilidade de imprecisões.

## Como é por dentro

- **App:** React Native com Expo, TypeScript e Expo Router.
- **Dados dos alimentos:** TBCA (USP) e Open Food Facts.
- **Servidor:** Node.js, com login, perfil e a chamada à IA.
- **Banco:** PostgreSQL em produção, SQLite para rodar local.
- **IA:** Google Gemini, chamado só pelo servidor. A chave fica no servidor, e não dentro do app.

### Uma curiosidade sobre a tecnologia

O planejamento do TCC previa Flutter. Durante o desenvolvimento encontramos dificuldades com essa tecnologia e migramos para React Native, que atendeu à mesma proposta funcional.

## Para rodar na sua máquina

Você vai precisar do **Node 24, a partir da versão 24.3**. Para rodar no iPhone, um Mac com Xcode.

```bash
npm ci
npm --prefix backend ci
```

Depois, copie os arquivos de exemplo e preencha as configurações locais. Os modelos `.env.example` podem fazer parte do repositório, mas as cópias com valores reais devem ficar fora dele:

```bash
cp .env.example .env.local
cp backend/.env.example backend/.env
```

A configuração de exemplo usa `http://localhost:3001` para testar no navegador. No aplicativo instalado em celular, configure `EXPO_PUBLIC_API_URL` com o endereço HTTPS do backend. No aparelho, localhost aponta para o próprio telefone. A chave `GEMINI_API_KEY` deve ser preenchida somente no backend. Sem a chave, a leitura dos dados e o áudio continuam independentes da IA.

Servidor local:

```bash
npm run backend:start
```

App:

```bash
npm start          # abre o Expo
npm run ios        # compila e abre no iPhone ou simulador
npm run android    # compila e abre no Android
```

> Os arquivos `.env` guardam senhas e chaves. Nunca suba nenhum deles para o GitHub.

## Testes

```bash
npm test
npm run typecheck
```

São os testes automatizados do repositório, mais a checagem de tipos do TypeScript. Na revisão de 11 de dezembro de 2026, todos os 131 testes passaram. A verificação de tipos deve ser executada após instalar as dependências; ela não foi repetida no ambiente dessa revisão. Os testes de integração com fontes externas e Gemini utilizam respostas simuladas e não medem a qualidade das explicações em uso real. Eles cobrem login, favoritos e histórico com sincronização, busca na TBCA, cálculo de porções, consulta de produtos e as rotas do servidor.

## De onde vêm os dados e as fotos

- **TBCA:** Universidade de São Paulo. A origem e o tratamento estão em `src/features/food/data/SOURCE.md`.
- **Open Food Facts:** base colaborativa, consultada pela API pública. Por ser colaborativa, às vezes um produto está incompleto ou nem existe ainda.
- **Fotos dos alimentos:** o catálogo local utiliza Wikimedia Commons e Public Domain Pictures, com créditos e licenças em `assets/images/foods/CREDITOS.md`. As fotografias de embalagens vêm do Open Food Facts. A ausência de foto é tratada com uma ilustração de categoria.

## Como o projeto foi feito

O trabalho foi conduzido em grupo, com divisão de tarefas combinada por WhatsApp. O aplicativo, o servidor e o banco de dados foram desenvolvidos por Ryan Marinho.

Foram usadas ferramentas de IA como apoio:

- **Claude (chat):** front-end (a partir do protótipo feito no Figma), ícones, paleta de cores, organização do banco de dados, integrações do servidor e depuração de código.
- **ChatGPT:** apoio no refinamento da interface, nas integrações, na revisão e correção de código, na elaboração e análise de testes e na documentação, além da criação da logo a partir de referências visuais. As sugestões das ferramentas foram incorporadas ao desenvolvimento sob responsabilidade do autor do aplicativo.

## Documentação

- [Testes automatizados](docs/testes-automatizados.md): distribuição dos 131 casos, execução e limites da verificação.
- [Lacunas declaradas](docs/lacunas-declaradas.md): o que o trabalho não fez, o que fez só em parte e o que mudou em relação ao planejamento.

## Quem fez

Cauã Ortega Alves, Lucas Massaharu T. Senaga, Mateus Ortega Alves, Rogério Lopes Junior e Ryan Marinho.

Orientador: Prof. Alvaro Nunes.

## Licença

Veja o arquivo [LICENSE](LICENSE).
