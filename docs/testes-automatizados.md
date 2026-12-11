# Testes automatizados

Em 11 de dezembro de 2026, a suíte foi executada nesta cópia antes e depois da limpeza de comentários. As duas execuções terminaram com 131 testes aprovados, nenhuma falha e nenhum teste ignorado. Nenhum caso de teste foi retirado ou desativado.

## Distribuição

| Arquivo | Testes | O que verifica |
| --- | ---: | --- |
| `backend/postgres.test.mjs` | 7 | Configuração do adaptador, transações, autenticação, operações assíncronas e falhas com dependências simuladas |
| `backend/product-explanation.test.mjs` | 8 | Evidência canônica, quantidade, unidade, limites e respostas inválidas na explicação de produtos |
| `backend/profile.test.mjs` | 5 | Isolamento de contas, validação de operações e persistência de favoritos e histórico |
| `backend/server.test.mjs` | 19 | Rotas HTTP, autenticação, sessões, persistência local, limites e falhas da IA |
| `src/features/auth/auth-api.test.js` | 10 | Validação de credenciais, configuração, sessões e mensagens de erro do cliente |
| `src/features/food/utils/food-api.test.js` | 54 | Integridade nutricional, consultas, alternativas, cache, controle de voz, fotos e ilustrações |
| `src/features/food/utils/official-foods.test.js` | 15 | Registros TBCA, busca local e consistência dos grupos e das alternativas exploratórias |
| `src/features/food/utils/portion.test.js` | 4 | Quantidades, proporcionalidade, dados ausentes, traços e unidades |
| `src/features/profile/library.test.js` | 9 | Armazenamento, sincronização, operações offline, limites e referências antigas |
| **Total** | **131** | **39 testes de backend e 92 do cliente e das regras auxiliares** |

## Executar

Na pasta do projeto, com Node 24 a partir da versão 24.3:

```bash
npm test
```

Após instalar as dependências, execute separadamente:

```bash
npm run typecheck
```

A checagem de tipos e a compilação para celular não foram executadas no ambiente desta revisão. O arquivo de saída em `resultado-testes.txt` registra a execução da suíte após a limpeza.

## Alcance dos resultados

As chamadas ao Gemini e às fontes externas utilizam respostas simuladas. Os testes do adaptador PostgreSQL não substituem uma verificação em uma instância real. Os testes de voz verificam o controlador e não a qualidade do áudio em um telefone. Os resultados não constituem avaliação de usabilidade, validação clínica ou auditoria completa de segurança.
