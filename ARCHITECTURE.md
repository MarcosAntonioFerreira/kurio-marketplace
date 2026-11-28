# Arquitetura proposta

## Organização e escolhas

SPA React + TypeScript com Vite como ferramenta de build proposta. TanStack Router controla rotas e busca tipada, TanStack Query controla o estado remoto e Axios transporta REST. Tailwind e shadcn/ui implementam os padrões do Figma. Zod, React Hook Form e Decimal.js são opções propostas para validação, formulários e aritmética ETH. Versões e compatibilidade serão conferidas na etapa autorizada.

| Local proposto | Responsabilidade |
| --- | --- |
| src/app e src/routes | Bootstrap, providers, navegação, guards, retorno ao fluxo anterior e páginas 404 |
| src/features | Domínios catálogo, conta/sessão, carrinho, checkout/pedidos. Perfil, favoritos e carteiras junto aos domínios que os possuem |
| src/contracts e src/lib | DTOs, esquemas e erros compartilhados com MSW, cliente Axios e infraestrutura de conexão |
| src/components/ui | Primitivos shadcn/ui adaptados ao Figma, tokens e padrões de acessibilidade |
| src/mocks | Worker, handlers REST/Socket.IO, estado persistente, fixtures e controle/reset de cenários |
| tests/e2e | Cenários isolados, fluxos, snapshots e evidências Playwright |

## REST, sessão e cache

- Os contratos serão documentados com métodos, payloads, respostas e erros. Recursos mínimos são sessão/conta, NFTs, favoritos, carrinho, cotação, pedidos, perfil e carteiras. Padronizar validação, sessão inválida, permissão, ausência, conflito e falha transitória.
- Busca, filtros combináveis, ordenação e paginação pertencem à URL. Chaves Query incluem parâmetros normalizados e, para recursos privados, identidade da sessão/usuário. Propagar AbortSignal ao Axios e ignorar atualizações obsoletas. Expor loading, vazio, erro, sucesso e atualização em segundo plano.
- Recuperar a sessão pela API simulada antes de decidir sobre rotas privadas. Em expiração, preservar destino e contexto do checkout associados ao usuário. Ao sair ou trocar de conta, cancelar operações de leitura, limpar cache privado e descartar callbacks e subscriptions da sessão anterior. O simulador valida titularidade de cada recurso privado e usa credenciais fictícias sem persistir senhas em claro.
- Favoritos usam atualização otimista com snapshot, rollback e invalidação. Leituras podem repetir falhas transitórias de modo limitado. Mutations comuns exigem recuperação explícita. Tentativas de pedido reutilizam a chave original quando o resultado é desconhecido.

## Carrinho, cotação e pedido

- Persistir carrinho por visitante ou usuário no simulador, com chave por NFT e edição. A migração após login deve acontecer uma vez, reconciliar disponibilidade e sinalizar conflitos. ETH trafega em strings decimais, quantidades são inteiras e o servidor simulado determina subtotal, desconto, taxa de rede e total.
- A revisão guarda a cotação aceita. Alterações detectadas por REST ou eventos invalidam a confirmação até nova revisão. A criação revalida cotação e disponibilidade e deduplica por usuário e chave de idempotência. Mesma chave e payload recuperam o mesmo pedido, payload diferente gera conflito.
- Persistir referência da tentativa antes do envio para recuperar timeout, refresh e reconexão. O simulador mantém pedido pendente, confirmado ou recusado. Estados terminais não regridem. A confirmação renderiza o recibo imutável retornado pelo simulador. A confirmação e o abatimento das quantidades compradas são aplicados uma vez no estado simulado. Falhas preservam o carrinho.

## Tempo real e mocks

- Propor socket.io-client com transporte WebSocket explícito e integração MSW via @mswjs/socket.io-binding. Confirmar a API instalada, handshake e limitações de transporte, namespace, payload e acknowledgements. Os handlers HTTP e de eventos usam o mesmo estado persistido, que é atualizado antes da emissão.
- Eventos nft.updated e order.updated carregam ID estável, recurso e versão. Validar escopo da sessão, deduplicar e descartar versões antigas. Atualizar ou invalidar consultas afetadas, reconciliar leituras ativas via REST após reconexão e limpar listeners ao encerrar a sessão. A reconciliação respeita a versão mais recente.
- MSW inicia antes das operações de dados e é ativado por configuração no desenvolvimento, testes e build público. Fixtures incluem pelo menos dois usuários, catálogo suficiente e cenários reproduzíveis de sucesso/vazio, latência variável e fora de ordem, timeout, indisponibilidade, HTTP 4xx/5xx, sessão expirada, acesso não autorizado, conflito de cadastro, erros de formulário, cupom inválido/expirado, mudança de preço/estoque e confirmação/recusa de pagamento, inclusive timeout após criação. Reset restaura dados, sessão, relógio/cenário, pedidos, idempotência e disparos pendentes. A UI usa os mesmos contratos com o worker ativo.

## Interface, testes e hospedagem

- Implementar os frames disponíveis e adaptar estados adicionais no mesmo padrão. Validar 390, 768 e 1440 px. Reservar dimensões de imagens e skeletons, respeitar movimento reduzido, anunciar falhas/alterações e manter foco visível. Registrar substituições de assets, decisões de UX e desvios do Figma.
- Playwright controla preparo de cenário, relógio, latência e eventos via camada de mocks, com isolamento por teste. Lighthouse mede o build otimizado com fontes, imagens e funcionalidades entregues.
- Propor Vercel com fallback de rotas para index.html, preservando arquivo do worker e demais ativos. Publicar o build de demonstração com mocks ativos e verificar recarga, links diretos e Socket.IO na URL pública. Netlify e Cloudflare Pages também são aceitos pelo enunciado.

## Fundação implementada

- A rota temporária /fundacao é independente dos domínios futuros. GET /api/foundation/status devolve mensagem e parcela decimal. O cliente consulta com Axios por TanStack Query e valida a resposta com Zod. O formulário usa React Hook Form e Decimal.js.
- O cliente abre o transporte WebSocket em /socket.io no namespace padrão, emite foundation.hello após conectar e recebe foundation.ready pelo handler MSW. A versão publicada do binding 0.2.0 usa toSocketIo. A prova cobre handshake e troca de eventos textuais em navegador. Heartbeat prolongado, reconexão e sincronização dos eventos de negócio ainda precisam ser validados nas etapas correspondentes.
- MSW 2.15.0 satisfaz a faixa de pares do binding. TypeScript 6.0.3 satisfaz a faixa do typescript-eslint. A inicialização carrega o worker dinamicamente antes de importar a aplicação e o cliente Socket.IO. Os modos development e demo habilitam o MSW.
- O Button veio do registro shadcn/ui e usa tokens neutros temporários. A identidade visual depende das referências e dos assets que o usuário fornecerá nas etapas de interface.
- A configuração da Vercel seleciona o build demo e fallback SPA. A validação das regras no host público fica para a etapa de publicação.

## Catálogo e Home — etapa 3.2

- GET /api/nfts aceita q, category, collection, network, minPriceEth, maxPriceEth, segment, sort, page e pageSize. Responde com itens, paginação e contagens gerais por categoria e rede. Filtros combinam por AND, a faixa é inclusiva e empates usam o ID. GET /api/nfts/:id retorna detalhe, edições e versão. Erros previstos incluem 400 para query inválida, 404 para NFT ausente e 503 para falha do cenário.
- Os IDs públicos preservam os três dígitos dos exports. O seed padrão contém nove originais (nome, identificador, arte e preço das referências) e nove fictícios de 901 a 909, com reutilização circular dos nove exports. O cenário partial inclui 910. Classificação, datas, estoque, limites e ranking são simulados. Emerald mantém Kurio Apes como coleção e Kurio Editions na descrição. Galerias adicionais ficam vazias quando não há outra imagem distinta.
- Preços são strings e a comparação usa Decimal.js. A política de substituição automática do preço de exibição ao esgotar a edição padrão segue **pendente de decisão**. A API preserva o preço de exibição até uma mudança explícita.
- A Query usa a busca normalizada na chave e propaga AbortSignal ao Axios. O mock captura a resposta antes do atraso para exercitar obsolescência. nft.updated só é enviado depois da alteração e persistência do store. Deduplicação por evento e versão, cancelamento de leituras ativas e invalidação REST evitam regressão. Reconexão reconcilia as consultas; a saída da rota remove listeners e encerra o socket. O binding usa namespace padrão, WebSocket e heartbeat implementado na simulação.
- A rota /nfts/:id é uma apresentação técnica mínima para conferir a integração do card com a API. A interface completa de detalhe e os domínios privados aguardam aprovação.
- A Home usa Roboto Mono local e as composições originais por breakpoint. A 768 px foi adotado o cabeçalho compacto e uma grade de três colunas. Dock, marcas e elementos editoriais de etapas futuras aparecem como conteúdo visual sem disparar ações simuladas.

## Etapa 4 — contratos aprovados

| Método e rota | Entrada | Sucesso |
| --- | --- | --- |
| POST /api/auth/login | email, password | 200 com sessão e usuário público |
| POST /api/auth/register | name, email, password | 201 com sessão e usuário público |
| GET /api/session | Sessão do simulador | 200 com sessão ou null |
| DELETE /api/session | Identificador da sessão em X-Kurio-Session | 204 |
| GET /api/favorites | X-Kurio-Session | 200 com ids de NFTs da sessão |
| PUT / DELETE /api/favorites/:nftId | X-Kurio-Session, ID na rota | 200 com id e estado final do item |

Erros usam code e message. As operações privadas retornam 401 para sessão ausente, inválida ou expirada. Cadastro duplicado retorna 409 e NFT ausente retorna 404. O identificador da sessão é opaco e a camada simulada determina o titular. A simulação usa armazenamento do navegador, sem garantias de autenticação de produção.

### Sessão, favoritos e detalhe

- Autenticação em /login e /cadastro. O fluxo usa as rotas, consulta e mutations sobre Axios e MSW, com React Hook Form e Zod nos formulários. A tela preserva a URL de origem e a intenção de favorito. A ação após login só é confirmada depois de aceita pela API.
- Cada sessão simulada tem um identificador opaco novo e duração de 30 minutos. Sessão, cadastro e favoritos persistem em sessionStorage por aba. O mock mantém verificadores PBKDF2 com salt para cadastro/login e expõe apenas usuário público e metadados da sessão. O X-Kurio-Session vincula cada operação privada à sessão ativa no mock. Provedores externos e recuperação de senha estão fora desta integração.
- As chaves privadas incluem usuário e sessão. Logout, expiração ou substituição cancelam leituras, abortam mutations privadas em andamento e limpam consultas e mutations privadas. Respostas antigas são descartadas no cliente e as operações atrasadas revalidam a sessão no mock. A assinatura Socket.IO permanece pública para o catálogo. A etapa 4 não cria subscriptions privadas.
- Favoritos guardam IDs por usuário. A mutation otimista cancela leitura conflitante, guarda o estado anterior do item, impede uma segunda operação concorrente no mesmo NFT e aplica o resultado da API ou reverte somente aquele item. A Home e o detalhe consomem a mesma consulta privada.
- O detalhe usa a edição escolhida para preço unitário e subtotal via Decimal.js. A quantidade efetiva fica entre zero e o menor valor de estoque e limite. Eventos nft.updated revalidam a seleção via REST sem trocar automaticamente a edição. Preços adicionais e limites por edição são fixtures simuladas; a avaliação agregada 4,8 (19) reproduz os números visíveis do frame. A galeria exibe apenas arquivos disponíveis. A compra usa os controles de estoque descritos na seção de carrinho.
- POST /api/mock/account aceita reset, expire, fail-add, fail-remove e delay-read. Os cenários atuam no mock e o reset de conta é independente do reset do catálogo.

### Continuidade durante a autenticação

O antigo layout das rotas de autenticação desmontava a Home e montava uma segunda instância com capas substituídas por authBackdrop. Essa troca explicava a mudança visual dos NFTs e a perda do slide atual, inclusive quando os parâmetros da consulta continuavam equivalentes.

A rota raiz agora mantém a mesma instância da página de origem durante login e cadastro. O contexto mantém a chave de catálogo normalizada, URL e rolagem. O fundo fica inerte no desktop e invisível no mobile. O Hero pausa enquanto a autenticação está aberta. As revalidações e assinaturas públicas de Socket.IO permanecem ativas. A notificação de cadastro fica acima do roteador, sobrevivendo ao retorno à rota anterior. O menu da conta confirma logout antes de chamar a API e reaproveita a limpeza da sessão.

## Etapa 5 — perfil, carteiras e favoritos

| Método e rota | Entrada e saída |
| --- | --- |
| GET / PATCH /api/profile | Leitura e atualização dos dados do coletor autenticado. PATCH retorna perfil confirmado com nome, usuário, e-mail, ENS, apelido e avatar. |
| PATCH /api/profile/password | Senha atual e nova senha. A senha atual é verificada antes de atualizar o salt e o verificador PBKDF2. Retorno 204. |
| GET / POST /api/wallets | Leitura das carteiras da conta ou criação de carteira com os campos do frame. Retorno 200 ou 201. |
| PATCH / DELETE /api/wallets/:id | Atualização ou remoção restrita à conta autenticada. Retorno 200 ou 204. |

- O identificador X-Kurio-Session continua exigido nas operações privadas. Consultas e mutations compartilham a limpeza por sessão existente. A camada simulada verifica a titularidade, e os callbacks só reconciliam o cache com a sessão que iniciou a operação.
- Os dados da conta, verificadores PBKDF2, perfil, avatar, carteiras e favoritos agora ficam em localStorage por origem. A sessão permanece em sessionStorage com a duração existente. A migração copia o estado legado por aba somente quando ainda não há estado persistente e remove a chave antiga. O reset limpa ambas as versões dos dados e a sessão desta aba. A simulação continua limitada ao navegador e à mesma origem.
- O contrato Wallet distingue principal e secundária. A validação EVM cobre prefixo 0x e 20 bytes hexadecimais. Solana exige Base58 de 32 bytes. A unicidade considera rede e endereço normalizado, preservando diferenciação de maiúsculas no Base58. O checkout reutiliza o contrato sem depender da interface de cadastro. A indicação de carteira secundária igual à principal no frame não foi transformada em um segundo cadastro duplicado.
- O avatar aceita PNG, JPEG ou WebP de até 250 KB. O perfil e o controle da conta refletem o avatar confirmado pela API.
- A página de favoritos lê a relação privada já existente e compõe o catálogo com consultas públicas por ID. O desfavoritamento otimista remove imediatamente o cartão e o rollback o restaura caso a API falhe. As rotas /perfil, /carteiras e /favoritos redirecionam para autenticação e preservam o destino de retorno.

## Etapa 6 — carrinho, pagamento e pedidos

- `GET /api/cart` consulta a cotação atual. `PUT /api/cart/items` recebe NFT, edição e quantidade, com zero para remover e `X-Kurio-Add` para incremento. `PUT /api/cart/coupon` aplica ou remove o cupom. O visitante usa um identificador local. Na primeira consulta autenticada, o mock incorpora o carrinho visitante com limite por edição e consome a origem. O cache autenticado usa conta e sessão.
- `POST /api/orders` recebe revisão, carteira e provedor, com `Idempotency-Key`. A mesma chave recupera a tentativa original e uma reutilização com conteúdo diferente retorna 409. `GET /api/orders/:id` exige a conta proprietária. Estados terminais preservam o snapshot da cotação. A UI guarda a tentativa na aba para retomar após falha de transporte ou autenticação.
- `nft.updated` invalida a cotação do carrinho e do pagamento. `order.updated` envia ID de evento, pedido e versão pela conexão Socket.IO da sessão. O cliente consulta o REST ao receber uma versão nova, ao conectar ou reconectar e periodicamente enquanto pendente.
- O checkout reutiliza as carteiras do perfil. As operações são locais e simuladas. Na Home de 414 px, a comparação com o frame confirmou a composição de duas colunas, Hero, abas, badge e dock. Permanecem diferenças nos indicadores do Hero, nos tamanhos dos botões de favorito e na arte de alguns itens da fixture do catálogo.

## Etapa 7 — fechamento

- Conversão monetária complementar e determinística na interface. Polygon usa 1.000 POL por ETH e Solana usa 12,5 SOL por ETH. Os valores têm indicação de simulação. Contratos, ordenação, filtros, taxas, subtotais, totais, cupom, revalidação e snapshot continuam em ETH. Nenhuma cotação externa participa do fluxo.
- GENESIS20 e KURIO10 são calculados pelo mock com aritmética decimal. EXPIRED10 é recusado, com EXPIRADO preservado como alias dos cenários anteriores.
- Perfil, carteiras, favoritos e telas de compra são carregados sob demanda. Os 15 novos NFTs usam derivadas WebP de 960 px. O script scripts/optimize-catalog-images.mjs reproduz a conversão a partir dos PNGs originais.
- As baselines de Home, detalhe, carrinho e pagamento são separadas por projeto Chromium desktop e mobile e plataforma de execução. O script de Lighthouse mede três rodadas por tela e perfil e grava os relatórios e medianas.

### Otimização e teste de reconciliação final

O MSW termina de iniciar antes da montagem do React. O cliente Socket.IO da assinatura pública é importado depois da montagem, e o catálogo cria suas fixtures na primeira consulta. O fundo do Hero mobile usa WebP sem perdas com preload. O carrossel inicia pela imagem ativa e carrega as demais em seguida ou quando o usuário navega.

O cenário de regressão usa um endpoint de mock para injetar na assinatura atual apenas o envelope de um pedido anterior. A publicação normal segue vinculada à conta e à sessão. A interface reconcilia apenas o pedido da rota atual e consulta o recibo pela API protegida.

## Saldo demonstrativo e biblioteca do colecionador

- O saldo inicial é armazenado na conta simulada por rede e endereço normalizado. O saldo disponível deriva dos pedidos confirmados e é revalidado na criação e na confirmação. A identidade da carteira e o valor em moeda nativa são congelados na tentativa. Pedidos recusados ou pendentes ficam fora do débito.
- A cotação REST mantém strings em ETH e inclui uma projeção em moeda nativa para carrinhos de uma única rede. A consulta autenticada também devolve o saldo projetado por carteira compatível. O checkout valida o provedor armazenado na carteira, com normalização de Coinbase.
- GET /api/orders e GET /api/collection exigem a sessão ativa. O histórico reutiliza os pedidos. A coleção soma os snapshots confirmados por NFT e edição. As consultas usam chaves privadas de conta e sessão.
- Carrinhos com redes diferentes podem ser montados. A confirmação exige uma única rede. Criadores e Aprenda são rotas estáticas carregadas sob demanda, com assets locais.

## Publicação da demonstração

A Vercel instala o lockfile com npm ci e gera dist no modo demo. O Service Worker é servido pela origem do frontend. O Axios resolve /api nessa origem e o socket.io-client usa WebSocket interceptado pelo MSW por meio de @mswjs/socket.io-binding. O fallback SPA preserva o acesso direto às rotas. A simulação e a persistência ficam no navegador, por origem. A homologação pública deve confirmar o registro do worker, respostas REST e atualização e recuperação dos pedidos.
