# Etapa 3.1 — Auditoria visual e proposta de contratos

## 1. Inventário e verificações

Método: enumeração local, abertura/decodificação System.Drawing dos PNGs, verificação de alfa nos assets PNG, parsing XML dos SVGs, dimensões/viewBox, inspeção de referências internas/externas, SHA-256 e comparação visual dos frames e rasters em folhas de contato e recortes. As referências estão ignoradas pelo Git e não aparecem em `git ls-files design-reference`. As folhas de contato foram temporárias, fora do repositório.

**47 assets, 3.544.164 bytes.** 16 PNGs abertos e 31 SVGs com XML válido e dimensões positivas. Todos os SVGs têm viewBox com a mesma proporção da declaração width/height, sem referências externas detectadas. `hide-icon.svg` e `pin-location-icon.svg` usam máscaras locais. A inspeção estrutural não valida integralmente recorte de traços em renderização. `union-icon.svg` tem uma borda que toca x=0 e pontos de controle ligeiramente fora do viewport, o que não comprova corte visível. Conferir glyphs e máscaras no browser nos tamanhos finais.

Caminhos relativos a `public/assets/`. Dimensões intrínsecas em px. A coluna SHA mostra prefixos para leitura. A comparação de duplicatas usou hashes completos.

| Caminho | Formato | Dimensão [viewBox para SVG] | Bytes | Transparência | SHA-256 |
| --- | --- | --- | ---: | --- | --- |
| `banners/desktop/emerald-ape-banner-genesis-limitado.png` | PNG | 574x500 | 544370 | Alfa <255 | `9058811ED27D` |
| `banners/desktop/emerald-ape-banner-hero.png` | PNG | 450x450 | 352652 | Alfa <255 | `AD0D0C01B064` |
| `banners/desktop/neon-vessel-banner-digital-selecionada.png` | PNG | 578x500 | 537320 | Alfa <255 | `FFC551DC13BC` |
| `banners/desktop/sage-nomad-banner-oferta-limitada.png` | PNG | 620x732 | 881178 | Alfa <255 | `B1938B668E43` |
| `banners/mobile/background-banner-hero.png` | PNG | 366x190 | 107244 | Alfa <255 | `41D927897B96` |
| `banners/mobile/emerald-ape-banner-hero-1.png` | PNG | 138x138 | 38262 | Alfa <255 | `3C0430399731` |
| `banners/mobile/sage-nomad-banner-hero-2.png` | PNG | 58x58 | 7972 | Alfa <255 | `72148A3D620E` |
| `brand/kurio-logo.svg` | SVG | 47x11 [0 0 47 11] | 4496 | Fundo sem pintura | `54EC366119A4` |
| `icons/close-icon.svg` | SVG | 12x12 [0 0 12 12] | 724 | Fundo sem pintura | `BBE3602C030F` |
| `icons/facebook-icon.svg` | SVG | 8x16 [0 0 8 16] | 283 | Fundo sem pintura | `77E65D5B8062` |
| `icons/google-icon.svg` | SVG | 20x20 [0 0 20 20] | 2061 | Fundo sem pintura | `F62F8FB47728` |
| `icons/heart-favorite-icon.svg` | SVG | 20x18 [0 0 20 18] | 1650 | Fundo sem pintura | `562FA1D38183` |
| `icons/hide-icon.svg` | SVG | 17x15 [0 0 17 15] | 3565 | Fundo sem pintura | `8598BE9D0F01` |
| `icons/instagram-icon.svg` | SVG | 16x16 [0 0 16 16] | 1503 | Fundo sem pintura | `31725191AEE8` |
| `icons/linkedin-icon.svg` | SVG | 15x15 [0 0 15 15] | 442 | Fundo sem pintura | `BA66B7B87904` |
| `icons/login-logout-icon.svg` | SVG | 18x17 [0 0 18 17] | 660 | Fundo sem pintura | `C081570BFE31` |
| `icons/mail-icon.svg` | SVG | 15x12 [0 0 15 12] | 1117 | Fundo sem pintura | `33C9D26DB1EE` |
| `icons/search-icon.svg` | SVG | 20x20 [0 0 20 20] | 976 | Fundo sem pintura | `DA8E0CE7A8A0` |
| `icons/star-icon.svg` | SVG | 12x12 [0 0 12 12] | 1168 | Fundo sem pintura | `E0FC9A4429CA` |
| `icons/thank-you-icon.svg` | SVG | 66x80 [0 0 66 80] | 6109 | Fundo sem pintura | `5149DF4A453A` |
| `icons/twitter-icon.svg` | SVG | 16x13 [0 0 16 13] | 1131 | Fundo sem pintura | `2322C37CA2D6` |
| `icons/union-icon.svg` | SVG | 19x14 [0 0 19 14] | 1024 | Fundo sem pintura | `855CC3464787` |
| `icons/user-icon.svg` | SVG | 12x15 [0 0 12 15] | 1242 | Fundo sem pintura | `A55A1F5C503E` |
| `icons/desktop/activity-icon.svg` | SVG | 16x16 [0 0 16 16] | 877 | Fundo sem pintura | `E69419E31ADE` |
| `icons/desktop/arrow-down-icon.svg` | SVG | 20x20 [0 0 20 20] | 485 | Fundo sem pintura | `046D70449183` |
| `icons/desktop/cart-icon.svg` | SVG | 24x24 [0 0 24 24] | 1353 | Fundo sem pintura | `D9D482C082DB` |
| `icons/desktop/danger-icon.svg` | SVG | 16x15 [0 0 16 15] | 714 | Fundo sem pintura | `C06518B57669` |
| `icons/desktop/download-icon.svg` | SVG | 16x16 [0 0 16 16] | 649 | Fundo sem pintura | `564F22291B5C` |
| `icons/desktop/image-icon.svg` | SVG | 20x20 [0 0 20 20] | 947 | Fundo sem pintura | `868ED397CD16` |
| `icons/desktop/pin-location-icon.svg` | SVG | 14x17 [0 0 14 17] | 1304 | Fundo sem pintura | `CCAB3415ED6B` |
| `icons/arrow-left-icon.svg` | SVG | 8x14 [0 0 8 14] | 303 | Fundo sem pintura | `6E5C8A2C934D` |
| `icons/mobile/cart-full-icon.svg` | SVG | 18x17 [0 0 18 17] | 1041 | Fundo sem pintura | `4092301444AB` |
| `icons/mobile/filter-icon.svg` | SVG | 17x17 [0 0 17 17] | 931 | Fundo sem pintura | `9CBDBEA8CA8C` |
| `icons/mobile/heart-favorite-full-icon.svg` | SVG | 20x18 [0 0 20 18] | 833 | Fundo sem pintura | `87AF91A069A9` |
| `icons/mobile/home-icon.svg` | SVG | 16x17 [0 0 16 17] | 818 | Fundo sem pintura | `42F6D81C9F5D` |
| `icons/mobile/scan-icon.svg` | SVG | 27x24 [0 0 27 24] | 3202 | Fundo sem pintura | `57CA93251E34` |
| `icons/mobile/user-full-icon.svg` | SVG | 14x17 [0 0 14 17] | 643 | Fundo sem pintura | `FD08A0D90017` |
| `icons/mobile/wallet-icon.svg` | SVG | 21x19 [0 0 21 19] | 844 | Fundo sem pintura | `247176363920` |
| `nfts/nft-cosmic-bloom-118.png` | PNG | 224x286 | 122237 | Alfa <255 | `EF0133E8B549` |
| `nfts/nft-emerald-ape-042.png` | PNG | 250x250 | 114725 | Alfa <255 | `22CE0EAEE088` |
| `nfts/nft-golden-beat-207.png` | PNG | 250x250 | 118041 | Alfa <255 | `016439805F33` |
| `nfts/nft-golden-frequency-071.png` | PNG | 250x250 | 118041 | Alfa <255 | `016439805F33` |
| `nfts/nft-golden-signal-160.png` | PNG | 250x250 | 118041 | Alfa <255 | `016439805F33` |
| `nfts/nft-ivory-baron-088.png` | PNG | 250x250 | 108129 | Alfa <255 | `BEC55152EB70` |
| `nfts/nft-neon-vessel-552.png` | PNG | 250x250 | 108129 | Alfa <255 | `BEC55152EB70` |
| `nfts/nft-sage-nomad-009.png` | PNG | 250x250 | 112364 | Alfa <255 | `529A69C54211` |
| `nfts/nft-violet-nomad-314.png` | PNG | 250x250 | 112364 | Alfa <255 | `529A69C54211` |

Duplicatas exatas: Golden Beat/Frequency/Signal, Ivory Baron/Neon Vessel e Sage Nomad/Violet Nomad. Preservar os caminhos exportados e as identidades dos nove registros. Cosmic Bloom é o único NFT com imagem vertical, apesar da semelhança com Sage/Violet.

## 2. Referências por tela e uso dos assets

Os nove PNGs desktop têm 1440 px de largura. Os seis mobile têm 414×896 px e mostram o recorte visível, sem evidência sobre o conteúdo abaixo dele. A validação final inclui 390, 768 e 1440 px conforme o desafio.

| Tela | Altura desktop, mobile | Observação e vínculo |
| --- | --- | --- |
| Início | 3668, 896 | Header com Kurio, busca e carrinho. Hero desktop com Emerald 450×450. Hero mobile com fundo 366×190, Emerald 138² e sobreposição Sage 58². Os três banners desktop restantes mapeiam ao destaque lateral Sage e aos dois blocos inferiores Emerald/Neon. Catálogo usa os nove PNGs, rótulo RARO e paginação. Mobile usa busca, filtro, duas colunas desencontradas e barra inferior côncava com scan. |
| Detalhes do NFT | 2246, 896 | Emerald. Desktop tem colunas de miniaturas, imagem e dados, abas/relacionados e rodapé. Mobile tem voltar, favorito, arte com painel sobreposto e compra/quantidade no rodapé do painel. Usar busca para ampliar apenas se o contexto corresponder, coração, estrela e compartilhamento com mail/LinkedIn/Twitter. |
| Carrinho de NFTs | 1754, 896 | Desktop tem linhas/stepper, resumo e recomendações. Mobile empilha cartões com miniaturas, quantidades e painel de cupom/totais. O quarto item mobile é Golden Beat. |
| Pagamento | 1657, 896 | Desktop divide campos e revisão. Mobile prioriza cartões de carteiras e opções de provedor com CTA inferior. Há nomes/monogramas, ícone genérico wallet e miniaturas na revisão desktop. |
| Confirmação de Pedido | 1657, — | Painel central com thank-you, close, miniaturas, cabeçalho de transação e CTA. Adaptar em mobile com base nessa referência. |
| Login | 1981, 896 | Desktop mostra painel sobre início, mobile usa tela dedicada. Kurio, hide e marcas Google/Facebook. |
| Cadastro | 1981, 896 | Mesmo padrão de login, com dados de perfil e confirmação de senha. |
| Perfil do Colecionador | 1080, — | Navegação lateral privada e formulário, com controles de senha e avatar. Adaptar em mobile. |
| Carteiras | 1080, — | Navegação lateral privada, formulário principal e seção secundária. Usar seta, pin, ícones privados conforme correspondência. Adaptar em mobile. |

**Ícones.** Mobile: home, coração preenchido, scan, cart-full e user-full no dock. Filter no início, arrow-left nos fluxos internos, wallet como ícone genérico de carteira. Desktop: cart no header, arrow-down em seletores, pin-location em campos de localidade, image em contexto de mídia/avatar quando adequado. Activity e download correspondem a áreas fora da entrega. Danger é candidato a feedback de erro, com uso exato a confirmar. Compartilhados: heart contornado, search, star, hide, close, user, login-logout, mail, thank-you, Google/Facebook e redes do footer. Union tem forma de player e é candidato ao ícone de vídeo do rodapé.

## 3. Lacunas, nomes e divergências

- Galeria: as quatro miniaturas do detalhe desktop têm a mesma arte visível com destaque de seleção. Há uma arte Emerald de catálogo e uma versão maior do hero, sem exports separados de ângulos. A proposta é usar uma imagem real e permitir galeria com várias imagens quando houver mídia distinta. Evitar apresentar cópias como imagens diferentes.
- Carteiras e avatar: existe ícone de carteira genérico e ícones de usuário/imagem. Não foram encontrados logos separados para MetaMask, WalletConnect e Coinbase, nem avatar personalizado. Usar monogramas e símbolos coerentes com o frame e placeholder inicial; preservar suporte ao avatar simulado enviado pelo usuário. Não há ícone dedicado de remoção/lixeira ou de menu de reticências entre os exports identificados.
- Editorial: o início desktop tem cards de editorial com imagens reconhecíveis do catálogo. Não há export editorial próprio. Páginas editoriais e ações auxiliares seguem o escopo do CHALLENGE. Confirmar tratamento do bloco de início para manter fidelidade.
- Nomes: coração usa `heart` e nenhum arquivo usa `hearth`. Variações de sufixos `full`, idioma nos banners, `union-icon` genérico e posições compartilhado/desktop/mobile são inconsistências semânticas menores. `icon.svg` e `OWN THE FUTURE OF_DIGITAL ART.svg`, vistos nas abas do IDE, não constam na árvore auditada. O texto do hero pode usar HTML.
- Divergências: no login/cadastro desktop, os cards atrás dos formulários mostram Emerald com arte dourada, Neon com Emerald, Golden Beat com Emerald e Golden Frequency com Sage. Início desktop e exports alinham as artes pelos nomes e são a fonte candidata. Golden Frequency aparece com rótulo/preço no login/cadastro e a arte dourada aparece no início. No carrinho/pagamento desktop, Violet exibe token #0009 e Ivory #0552, enquanto a confirmação usa #0314 e #0088, coerentes com os títulos. O detalhe desktop lista 1/1, 1/10, 1/50 e Aberta. O mobile mostra 1/10 duas vezes. Proposta: variantes do desktop. O carrinho mobile mostra subtotal 8.92 ETH, mas as linhas visíveis somam 8.14 ETH; 8.936 é o subtotal exibido mais 0.016. Desktop soma corretamente 26.83 + 0.016 = 26.846. Usar a API como fonte dos totais. A descrição cita Kurio Editions e a ficha diz Kurio Apes; preservar a primeira como texto da descrição e usar Kurio Apes como coleção estruturada, mediante aprovação.

| NFT | Sufixo do título | Preço ETH observado | Evidência e ponto de uso |
| --- | --- | --- | --- |
| Emerald Ape | 042 | 1.19 | Início/detalhe, carrinho, revisão, recibo. Hero e banner Genesis |
| Sage Nomad | 009 | 1.69 | Início desktop/mobile. Destaque lateral desktop e miniatura do hero mobile |
| Neon Vessel | 552 | 1.99, referência anterior 2.29 | Início desktop e banner digital |
| Cosmic Bloom | 118 | 1.29 | Início desktop, relacionados. Propor moldura que preserve o retrato 224×286 |
| Violet Nomad | 314 | 1.39 | Início, relacionados, carrinho/revisão/recibo. Propor token 0314 |
| Ivory Baron | 088 | 1.79 | Início, relacionados, carrinho/revisão/recibo. Propor token 0088 |
| Golden Beat | 207 | 0.99 | Início, relacionados e carrinho mobile |
| Golden Frequency | 071 | 0.59 | Login desktop e relacionados |
| Golden Signal | 160 | 0.39 | Início desktop e relacionados |

## 4. Tokens e composição

- **Confirmados pelo Figma informado:** Kurio, Roboto Mono, foreground `#F5F1EB`, hero desktop Display/43 Bold, 700, 43 px, linha 70 px, tracking 0. Avaliar fonte variável local @fontsource-variable/roboto-mono quando a instalação for autorizada.
- **Amostras das exportações, não equivalentes a tokens do Figma:** base `#140D0A`, superfície `#241612`, faixa de rodapé `#38220F`, acento sólido `#D28A4C`. `#CFB28C` aparece no detalhe desktop e é candidato a texto secundário. Os CTAs mobile apresentam gradação em tons de cobre.
- **Estimativas de composição:** container desktop ~1200 px, margens ~120 px, filtro ~310 px e vão ~48 px até a grade em três colunas. Arte de card usual 250², moldura ~258×300 no frame. Detalhe com miniaturas ~100² e imagem renderizada ~404². Mobile com margens laterais ~24 px, grade em duas colunas e hero ~366×190. A largura de 768 px demanda adaptação sem frame próprio.
- **Estimativas de tokens:** base textual ~14–16 px desktop e mobile, preço ~16–18 px, título de detalhe desktop ~28 px. Usar os tamanhos como ponto de partida, tipografia monoespaçada e hierarquia por peso e contraste. Desktop usa botões retangulares com raio discreto (~4–6 px), miniaturas ~12–24 px e divisórias finas; mobile usa painéis mais arredondados (~12–28 px) e CTAs em pílula. Itens ativos têm borda, sublinhado ou indicador, além da cor.
- **Composição:** desktop tem breadcrumb, header baixo, footer com faixa institucional e colunas de navegação, forms em grid e auth em painel. Mobile usa cabeçalhos contextuais e auth full-screen. Dock inferior do início com recorte côncavo central, botão elevado com `scan-icon.svg` e margem de safe area. Propor recorte CSS e scan visual sem simular câmera ou sucesso. O filtro mobile tem gatilho visível, mas não há frame do drawer aberto. Propor drawer acessível com os mesmos campos da sidebar desktop.

## 5. Componentes compartilhados propostos

AppShell, DesktopHeader, MobileDock, Footer, Breadcrumbs, PageContainer, HeroBanner, NftCard, NftGrid e skeletons, SearchField, FilterPanel/Drawer, Tabs, SortSelect, Pagination, FavoriteButton, Gallery, EditionPicker, QuantityStepper, PriceLabel, FormField, Dialog e Feedback. Manter composição por domínio e reaproveitar shadcn/ui para primitivas conforme a arquitetura. Cartão, filtros e galeria são os primeiros candidatos de implementação. O restante entra quando houver consumidor real.

## 6. Modelagem proposta e exemplo

Identificador estável interno separado do sufixo editorial e tokenId na rede. Resumo da listagem traz a imagem principal, taxonomia, preço calculado na API e versão. Detalhe inclui descrição, galeria, atributos, criador opcional e edições, cada uma com ID, rótulo, preço, disponibilidade inteira e limite por compra. Categoria é taxonomia para filtro e coleção é agrupamento editorial. Datas e sinalizadores alimentam ordenação/abas. Rede é um enum do mock, sem chamadas a blockchain. Preços são strings decimais não negativas, sem expoente, tratados com Decimal.js. Quantidades são inteiros não negativos e os limites da operação são validados na API. Favoritos são relação `(userId,nftId)` privada.

Exemplo de proposta. Nome, imagem, token visual, coleção, rede, atributos, rótulo 1/50 e preço provêm da referência. IDs internos, categoria vinculada ao item, datas, estoques, limites, ordenação, criador e alt são exemplos ou metadados propostos.

```json
{
  "id": "emerald-ape-042",
  "name": "Emerald Ape #042",
  "tokenId": "0042",
  "description": "Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.",
  "categoryId": "arte-digital",
  "collection": { "id": "kurio-apes", "name": "Kurio Apes" },
  "network": "ethereum",
  "image": { "url": "/assets/nfts/nft-emerald-ape-042.png", "width": 250, "height": 250, "alt": "Ape com óculos verdes e jaqueta esmeralda" },
  "gallery": [],
  "displayPriceEth": "1.19",
  "defaultEditionId": "emerald-ape-042-50",
  "editions": [{ "id": "emerald-ape-042-50", "label": "1/50", "unitPriceEth": "1.19", "availableQuantity": 8, "purchaseLimit": 3 }],
  "attributes": ["Óculos", "Esmeralda", "Raro"],
  "creator": null,
  "listedAt": "2026-07-29T12:00:00Z",
  "trendingRank": 1,
  "featured": true,
  "version": 1
}
```

O exemplo abrevia as variantes. A versão proposta completa do Emerald deve considerar 1/1, 1/10, 1/50 e Aberta. Galeria vazia indica ausência de imagens adicionais; a imagem principal sempre existe. Listagem e detalhe levam em conta a mesma edição de exibição. Definir o comportamento de preço quando a edição padrão esgotar antes de codificar.

## 7. Contratos REST propostos

| Operação | Entrada | Saída e casos |
| --- | --- | --- |
| GET /api/nfts | q, category, collection, network, minPriceEth, maxPriceEth, segment, sort, page, pageSize | 200 com items, page, pageSize, totalItems, totalPages e facets quando usadas. Combinar filtros entre grupos com AND, opções de um grupo com OR se o controle permitir múltiplas escolhas. Busca normalizada por nome/token/coleção. Ordenar antes de paginar, com desempate estável por id. Filtrar faixa inclusiva pelo displayPriceEth. Resultado vazio é 200. |
| GET /api/nfts/:id | ID estável | 200 com detalhe, edições e version. 404 para NFT ausente. Edição esgotada continua no detalhe com availableQuantity=0. |
| GET /api/favorites, PUT/DELETE /api/favorites/:nftId | Sessão autenticada e ID na mutation | Leitura da coleção do usuário e inclusão/remoção idempotentes propostas. 401/403 e 404 aplicáveis. Rollback na mutation otimista. Implementação conforme etapa de conta aprovada. |

`segment` proposto como all/new/trending e `sort` como newest/price-asc/price-desc, com novos/em alta fixados por metadados determinísticos. Primeiro tamanho de página proposto 9. O Router normaliza os parâmetros da URL, volta à página 1 ao mudar critério e mantém histórico. A Query usa a forma normalizada da consulta na chave, propaga AbortSignal via Axios e evita regredir versão. Erros propostos com `code`, `message` e `fieldErrors` quando aplicável. 400 para parâmetros inválidos, 404 para recurso ausente, 503 para falha simulada. Mutações privadas futuras usam 401/403 e 409 em disponibilidade/idempotência conforme o contrato.

## 8. Fixtures, estado e eventos

- Propor 18 itens no cenário padrão, nove originais e nove fictícios identificados no manifesto de fixtures. Com página de 9 há duas páginas, cobrindo navegação; os fictícios devem incluir resultados que deixem uma combinação de filtro com mais de nove itens e outras com poucos ou zero. Não replicar contagens ilustrativas do Figma. Cobrir pelo menos três redes e várias categorias/faixas, itens com valor empatado e edições disponíveis/esgotadas. Fixture de teste pode ter 19 itens se precisarmos de terceira página parcial para testar limites. Imagens reutilizadas para fixtures fictícias devem ser identificadas como reutilização.
- Seeds versionados e estado mutável compartilhado no simulador. Handlers REST e Socket.IO usam o mesmo store. Componentes acessam somente Query/Axios e eventos pelo socket. Persistir estado por versão de schema/cenário se necessário e isolar dados privados por sessão/usuário. Reset reconstrói o seed e limpa storage de simulação, relógio, atrasos, eventos pendentes e subscrições anteriores.
- `nft.updated` propõe eventId, nftId e version. Commit do store precede emissão. Invalidação de listas/detalhe e reconciliação por REST após reconexão. Ignorar evento duplicado/antigo e respostas obsoletas. O evento de pedido posterior usa orderId e escopo da sessão. Plano de cenários inclui alteração de preço/estoque, sequência fora de ordem, duplicata e perda de conexão.
- Carrinho futuro referencia NFT e edição e valida inteiro e limite. Cotação autoritativa captura preços/quantidades/cupom/taxas e versões relevantes. Revalidação detecta mudanças. Pedido idempotente guarda recibo com snapshot imutável. O catálogo expõe as chaves e versões necessárias sem implementar esses fluxos nesta etapa.

## 9. Performance e acessibilidade

Priorizar hero visível e mídia principal acima da dobra, lazy loading para miniaturas fora dela e dimensões/aspect ratio reservados. Preservar os pixels e os recortes originais. As duas artes de banner acima de 500 kB e a de ~881 kB merecem medição em Lighthouse antes de propor derivados. Usar fonte local com fallback monoespaçado, font-display e carregamento focado no uso acima da dobra. Evitar carregar todas as artes desktop no mobile. Testar zoom, 390/768/1440 px, contraste de cobre e texto secundário, labels, alvo confortável, foco visível/restituído e acesso ao conteúdo sob áreas fixas. Skeletons mantêm dimensões e respeitam movimento reduzido. O dock pode compartilhar foco e semântica com navegação comum, e o scan decorativo deve evitar anunciar uma ação que não existe.

## 10. Etapa 3.2 proposta

1. Aprovar fontes canônicas, taxonomia, preço de exibição, estratégia de galeria e fixtures.
2. Criar esquemas TypeScript/Zod, seed com origem de cada campo, store e handlers estritamente de catálogo/detalhe.
3. Integrar Router, Query, Axios e evento de mudança de catálogo conforme arquitetura; implementar início/detalhe e seus estados acessíveis apenas se fizerem parte da autorização 3.2.
4. Validar consultas combinadas, histórico, paginação, acesso direto, 404, edição esgotada e carregamento/falha, incluindo REST/Socket.IO no Playwright. Fazer comparação visual nos frames permitidos.
5. Registrar evidências, limitações e próximo passo. Fluxos de conta, carrinho e checkout dependem da autorização da etapa correspondente.

## 11. Riscos e decisões pendentes

Aprovar (a) Início + nomes de export como fonte das artes, confirmação/títulos como fonte dos tokens e detalhe desktop como fonte de edições, (b) política de galeria sem mídia adicional, monogramas/avatar e tratamento do bloco editorial e scan, (c) taxonomia, filtros, projeção do preço e conjunto inicial fictício, (d) escopo exato de interface na etapa 3.2. Os frames mobile mostram só seis telas a 414 px, e os demais layouts precisam de adaptação. O risco técnico maior é garantir consistência entre cache, store REST e eventos sem dados atrasados sobrescrevendo estado novo.

Validação da etapa: inventário, hashes, decodificação, parsing, amostragem visual, checagem Git. Build e E2E ficaram fora do escopo desta auditoria. Código, assets e arquitetura aprovada permanecem preservados.

### Atualização do inventário de setas — etapa 3.2

A árvore atual contém 49 assets, incluindo 33 SVGs. A seta esquerda está na raiz dos ícones e mantém o hash já registrado. A seta para baixo permanece em icons/desktop/ na árvore inspecionada.

| Caminho sob public/assets | Dimensão e viewBox | Bytes | SHA-256 (prefixo) | Aplicação |
| --- | --- | ---: | --- | --- |
| icons/arrow-right-icon.svg | 7×12 [0 0 7 12] | 315 | CD848750142F | Próxima página |
| icons/arrow-right-button-icon.svg | 13×11 [0 0 13 11] | 433 | FCBFE4E27970 | CTA do Hero mobile |
### Complemento da etapa 5

| Caminho sob public/assets | Formato | Dimensões | Bytes | SHA-256 (prefixo) | Uso |
| --- | --- | --- | --- | --- | --- |
| banners/mobile/sage-nomad-banner-3.png | PNG | 620×732 | 881178 | B1938B668E43 | Slide principal Sage Nomad no Hero mobile |

O arquivo tem o mesmo SHA-256 do banner desktop de oferta limitada. Os dois caminhos e os assets anteriores foram preservados.
