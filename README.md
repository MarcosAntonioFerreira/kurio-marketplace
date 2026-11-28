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
