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
