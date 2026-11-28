# NFT Marketplace

A fundação técnica oferece uma rota temporária em `/fundacao` para verificar REST, Socket.IO e precisão decimal.

## Executar localmente

Use Node.js e npm. O ambiente desta etapa usa Node.js 26.13.1 e npm 11.20.0.

```powershell
npm ci
npm exec -- playwright install chromium
npm run dev
```

Abra `/fundacao` na URL exibida pelo Vite. O REST mostra a resposta do Service Worker. O cliente Socket.IO envia um evento de saudação e apresenta a resposta do handler MSW. O formulário soma uma parcela decimal ao valor retornado pela API.

`VITE_ENABLE_MSW=true` habilita o worker. Os modos `development` e `demo` já incluem essa variável. O build padrão deixa o MSW desabilitado por padrão. Use o build de demonstração para verificar as integrações no preview.

```powershell
npm run build -- --mode demo
npm run preview
npm run lint
npm run typecheck
npm test
npm run audit
```

O teste inicia seu próprio servidor na porta 4173. Encerre o preview antes de executar o teste. Para auditar, mantenha o preview ativo na porta 4173 ou passe outra URL com `npm run audit -- <url>`. A auditoria da fundação grava HTML e JSON em `lighthouse-report/`. Os relatórios Playwright ficam em `playwright-report/` e traces de falhas em `test-results/`.

A configuração Vercel usa o modo `demo` e fallback SPA para acesso direto às rotas.

## Home e catálogo

A Home está em /. A rota /nfts/:id demonstra a leitura REST do detalhe. A demonstração de fundação permanece em /fundacao.

Os presets de mock do catálogo são default, partial, slow, out-of-order, offline-once e error-once. Configure VITE_CATALOG_SCENARIO no ambiente local ou defina sessionStorage['kurio.catalog.scenario'] no navegador e recarregue. O cenário partial inclui 19 NFTs. O cenário padrão tem 18.

No ambiente com MSW ativo, POST /api/mock/catalog é um controle de teste. Aceita objetos com type igual a reset, disconnect, duplicate ou old. Para simular alteração, envie type update, id, price em string ETH e quantity inteira para a edição padrão. Após reset, recarregue a página para recriar o cache e a conexão do cliente. Os controles não fazem parte da interface pública.

As capturas da Home são anexadas ao relatório Playwright e também ficam em test-results/.

## Contas fictícias da etapa 4

Use ana@example.test ou caio@example.test com a senha de demonstração KurioDemo2026!. A conta de Caio começa com Sage Nomad nos favoritos, e a de Ana começa vazia. A sessão e as alterações simuladas sobrevivem ao refresh na aba. Os dados de teste e o mecanismo de sessão servem à demonstração.

Para testar falha de adição ou remoção, envie fail-add ou fail-remove ao controle POST /api/mock/account e tente alterar um favorito. O erro é consumido uma vez. expire encerra a sessão do simulador; a próxima operação privada recebe 401. delay-read retarda a próxima leitura de favoritos. reset limpa a sessão e restaura as fixtures de conta. Após reset manual, recarregue a página.

## Newsletter demonstrativa

O formulário do rodapé valida o endereço e exibe uma confirmação temporária. A inscrição é apenas demonstrativa no navegador, sem envio, persistência do e-mail ou integração com um serviço externo.

## Perfil e carteiras simulados

Perfil, avatar, contas cadastradas, carteiras e favoritos permanecem no navegador após encerrar a sessão. Use o cenário reset de POST /api/mock/account para restaurar os dados iniciais e limpar a sessão da aba. fail-private simula uma falha transitória na próxima operação de perfil ou carteira. Esses dados não são enviados a serviços externos.

### Cenários de compra

No carrinho, use `KURIO10` para aplicar desconto e `EXPIRADO` para testar cupom expirado. No ambiente simulado, `POST /api/mock/checkout` recebe `{"type":"slow"}`, `decline`, `timeout`, `offline`, `success` ou `reset`. O cenário `timeout` cria o pedido e interrompe a resposta, permitindo retomar a mesma tentativa. `reset` limpa carrinhos e pedidos simulados.
