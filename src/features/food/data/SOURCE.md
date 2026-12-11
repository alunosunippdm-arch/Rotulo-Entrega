# TBCA no Rótulo

Fonte: Tabela Brasileira de Composição de Alimentos, base Composição de Alimentos em Medidas Caseiras. https://www.tbca.net.br/

Coleta de 14 de novembro de 2026: 5.877 fichas percorridas, 5.828 interpretadas, 49 pendentes não incorporadas. A data da coleta não é a data da análise nutricional nem certifica a edição da ficha. A coleta não abrange automaticamente todas as bases TBCA.

O arquivo tbca.json contém a projeção para uso offline, sem arredondar os números. Valores por 100 g são mantidos por 100 g, também para líquidos. Os estados numeric, trace, missing e below-limit são separados. Açúcar total não consta dos componentes coletados. Açúcar de adição, sal de adição e sódio não são intercambiáveis. Não há inferência com IA.

Trinta fichas ficaram com bloqueio preventivo após revisão aritmética: algum componente em g excede 100 por 100 g, ou algum ácido graxo excede os lipídios em mais de 0,2 g. O bloqueio não corrige a fonte nem comprova erro da TBCA. Essas fichas continuam identificáveis, com valores indisponíveis na projeção e fora das sugestões. As páginas originais devem ser conferidas. A revisão não valida clinicamente os demais dados.

O arquivo tbca-audit.json registra pendências, motivos dos bloqueios e SHA256 da coleta original. O original tbca-coleta.json e as páginas em cache devem permanecer guardados fora do pacote do app para rastreabilidade.

As condições de incorporação devem ser resolvidas no contato já iniciado pelo grupo com a TBCA. Acesso público às fichas não concede licença automática de reprodução ou distribuição. Este pacote prepara a avaliação técnica e não declara autorização da instituição.

A seleção de alternativas é regra do aplicativo, não recomendação ou endosso da TBCA. Só usa famílias e preparos explicitamente mapeados, melhora estrita no critério, valores conhecidos e mesma base. O servidor lê o mesmo tbca.json para recalcular a evidência enviada ao Gemini. Nunca usa valores do perfil como evidência canônica.

O parser de perfis mantém compatibilidade com identificadores antigos para não apagar favoritos preexistentes. A antiga base não é usada na busca ou nas rotas de IA. As referências antigas são identificadas como anteriores e não são convertidas automaticamente em fichas TBCA.

## Cobertura das alternativas

O mapeamento feito à mão está em tbca-alternative-groups.json. São 219 fichas em 79 grupos de alimento e preparo, com os códigos e nomes exatos da coleta. As demais fichas continuam disponíveis na busca. O mapa não é uma classificação fornecida pela TBCA.

A revisão acrescentou variedades de frutas frescas, pães, biscoitos, laticínios, feijões e pares de receitas de arroz e macarrão. Alimento cru e cozido, feijão drenado e com caldo, e receitas com e sem sal têm grupos separados. Cada grupo usa uma lista explícita de códigos; o aplicativo não deduz equivalência a partir de uma palavra no nome. A compatibilidade se refere à família e ao preparo descritos, não à identidade de todos os ingredientes, proporções ou alérgenos.

Na coleta atual, 152 das 219 fichas mapeadas à mão têm pelo menos uma opção com melhora material (ao menos 10% e 0,1 g, ou 5 kcal para energia) em algum dos três critérios. As 67 restantes não têm outra ficha do próprio grupo com melhora nos critérios disponíveis. Isso mede a cobertura das regras e sua consistência com o servidor, não validação clínica ou de usabilidade.

As sugestões consideram o critério selecionado. Os outros nutrientes podem aumentar ou diminuir; não há afirmação de superioridade nutricional geral. Não há comparação de açúcar total para a TBCA porque esse componente não consta da coleta. A ausência de uma sugestão pode decorrer de preparo ainda não mapeado, nutriente ausente, revisão da ficha ou falta de melhora entre os candidatos do grupo.

O script scripts/mapear-alternativas-tbca.mjs confere o mapa. Com --write, ele reconstrói apenas family e preparationCode em tbca.json. Nomes, valores, estados de ausência, marca, origem, datas, referências e hashes das páginas são preservados. O backend deve receber o mesmo tbca.json usado na compilação do aplicativo.

## Grupos ampliados

O arquivo tbca-auto-groups.json acrescenta 380 grupos e 1.534 fichas aos 79 grupos feitos à mão. Eles foram gerados por regra a partir dos nomes das fichas, sem conferência ficha a ficha por profissional de nutrição. Duas fichas só entram no mesmo grupo se tiverem o mesmo tipo de alimento e o mesmo preparo exato: cru, cozido, frito, grelhado, assado ou refogado; com ou sem sal, óleo e açúcar; molhos, casca, pele, forma e demais acréscimos descritos no nome. Variedades como integral, light, desnatado, cultivar, corte e marca podem variar dentro do grupo, e é entre elas que o aplicativo sugere alternativas. Os grupos ampliados têm preparationCode com o prefixo auto- e nunca reaproveitam fichas dos grupos feitos à mão.

Ficam fora dos grupos ampliados: alimentos para fins especiais, bebidas alcoólicas, fast food, refeições completas, fichas em revisão de qualidade e fichas sem outra ficha distinguível com o mesmo tipo e preparo. Vísceras têm grupos próprios.

Regras do motor para todos os grupos: a sugestão precisa melhorar o critério escolhido em pelo menos 10% e 0,1 g (5 kcal para energia), como na regra dos produtos de marca; não se sugere ficha com o mesmo nome e a mesma marca do alimento escolhido, nem repetições entre as sugestões, nem médias entre marcas ou sabores, que não são produtos que a pessoa possa escolher.

Na coleta atual, 1.315 das 5.828 fichas (22.6%) têm pelo menos uma sugestão (fibras: 637; energia: 896; gorduras saturadas: 775). Antes da ampliação eram 200 fichas (3,4%), com a regra anterior de qualquer melhora estrita. Os testes conferiram 4.694 sugestões, contando repetições entre critérios, e verificam que cada grupo ampliado mantém o mesmo estado de cru/cozido, fritura, sal, óleo e açúcar. Isso mede a cobertura e a consistência das regras, não validação clínica ou de usabilidade. A ausência de sugestão pode decorrer de não haver, na TBCA, outra ficha comparável com o mesmo preparo.

## Fotografias ilustrativas

As fotos locais estão associadas a códigos TBCA explícitos em food-photos.json. A primeira coleção contém nove fotografias usadas em 29 fichas. As fotos representam a aparência geral do alimento e não a amostra analisada, a variedade exata, a marca ou todos os ingredientes do preparo. Arroz cru, doces, bebidas e receitas não recebem automaticamente a foto de um ingrediente citado no nome.

A interface identifica essas imagens como Foto ilustrativa e oferece os créditos, o link da fonte e a licença. O catálogo registra autor e condições de cada arquivo. As fotografias permanecem sob suas respectivas licenças, inclusive as condições de compartilhamento pela mesma licença quando aplicáveis; não passam a receber automaticamente a licença do código do aplicativo. O arquivo recebido da fonte não é editado localmente. A proporção é preservada na exibição.

O instalador baixa os JPEGs no Mac antes de aplicar os componentes que os utilizam. Confere domínio, resposta HTTP, tipo, tamanho e dimensões e, no macOS, a decodificação pelo sistema. Se uma transferência falhar, o projeto não recebe um conjunto incompleto de imagens. Depois de compiladas, essas fotos funcionam offline. Fotografias de embalagens do Open Food Facts continuam seguindo o fluxo separado por código de barras.

## Ampliação do catálogo visual

A ferramenta COLETAR.mjs do pacote de catálogo visual percorre todas as fichas da coleta instalada e produz grupos de busca para fotografias. O agrupamento serve à apresentação visual. Não altera famílias de comparação nutricional, valores ou preparos usados nas regras de alternativas.

As buscas consultam metadados públicos do Wikimedia Commons. Uma candidata precisa ter formato JPEG, resolução mínima e autoria com uma licença Creative Commons de reutilização admitida pelo importador. Ilustrações, imagens identificadas como geradas por IA e alguns conflitos evidentes de preparo são filtrados. Esses filtros não comprovam sozinhos que a imagem é adequada. A galeria permite conferir as candidatas antes da instalação.

O relatório separa fichas inventariadas, grupos consultados, grupos com candidatas e fotos efetivamente aprovadas. Nenhuma foto candidata entra no app só por ser o primeiro resultado. A seleção exportada da galeria contém os identificadores das escolhas; o instalador recupera autor, fonte e licença da coleta e verifica a base usada. Fotos mais gerais são identificadas como Foto da categoria, sem afirmar que retratam a receita exata.

A cobertura visual real depende da seleção e dos downloads concluídos. O inventário completo não significa que todas as fichas já tenham fotografia. As pendências ficam registradas em RELATORIO-INSTALACAO.json, sem serem contadas como cobertura fotográfica.
