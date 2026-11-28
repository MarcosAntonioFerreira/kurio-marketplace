# Kurio Marketplace

Marketplace demonstrativo de arte digital com 24 NFTs. Explore o catálogo, salve favoritos, cadastre uma carteira e conclua uma compra simulada até o recibo.

## Comece pela demonstração

| Conta | E-mail | Senha fictícia |
| --- | --- | --- |
| Ana | `ana@example.test` | `KurioDemo2026!` |
| Caio | `caio@example.test` | `KurioDemo2026!` |

1. Busque **Emerald Ape #042** na Home e adicione uma edição disponível ao carrinho.
2. Entre como Ana. Cadastre uma carteira Ethereum em **Meu perfil → Carteiras** usando `0x1234567890123456789012345678901234567890` e WalletConnect.
3. Volte ao carrinho, confirme a compra e confira itens, rede, provedor e valores no recibo.
4. Saia e entre como Caio para verificar a separação entre as contas.

Cupons de teste: `KURIO10` (10%), `GENESIS20` (20%) e `EXPIRED10` (expirado). O [roteiro de homologação](HOMOLOGACAO.md) traz outras redes, carteiras, filtros, cenários de falha, reconexão e reset. Os pagamentos e a conexão de carteira são simulados.

## Instalação e comandos

Use Node.js 24.x para alinhar ao ambiente proposto para a Vercel e instale as versões do lockfile.

```sh
npm ci
npm exec -- playwright install chromium webkit
npm run dev
```

Abra a URL indicada pelo Vite. Para reproduzir o build publicado e auditar, use terminais separados:

```sh
npm run build -- --mode demo
npm run preview -- --port 4175
npm run audit -- http://127.0.0.1:4175
```

```sh
npm run lint
npm run typecheck
npm test
```

O Playwright usa a porta 4173 e gera HTML em `playwright-report/` e traces de falha em `test-results/`. As capturas de referência versionadas foram geradas no Windows. O Lighthouse gera HTML, JSON e medianas em `lighthouse-report/`. Veja [evidências e publicação](ENTREGA.md).

## Mocks e recuperação

- `VITE_ENABLE_MSW=true` habilita REST e Socket.IO simulados. Os modos `development` e `demo` incluem esse valor.
- `VITE_CATALOG_SCENARIO` seleciona o cenário do catálogo. Para uma aba, defina `sessionStorage['kurio.catalog.scenario']` e recarregue. Cenários: `default`, `partial`, `slow`, `out-of-order`, `offline-once` e `error-once`.
- Para reproduzir recusa, timeout, indisponibilidade, expiração de sessão e alteração de preço/estoque, use os comandos do [roteiro de homologação](HOMOLOGACAO.md). O roteiro inclui o reset de catálogo, conta e checkout.

## Arquitetura e entrega

React, TypeScript e Vite compõem a aplicação. TanStack Router trata rotas e contexto de navegação. TanStack Query coordena cache, mutations e sincronização. Axios usa REST relativo à origem. O MSW intercepta REST e usa um binding compatível com Socket.IO. Tailwind e shadcn/ui sustentam a interface.

- [Arquitetura, contratos REST, sessão e reconciliação](ARCHITECTURE.md)
- [Matriz do desafio, evidências e checklist de publicação](ENTREGA.md)
- [Enunciado oficial](CHALLENGE.md)
