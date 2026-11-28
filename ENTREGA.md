# Entrega do Kurio Marketplace

## Conferência do desafio

### Seis critérios eliminatórios

| Critério do §11 | Evidência na versão candidata |
| --- | --- |
| Uso efetivo da stack | React/TypeScript e componentes shadcn/ui com Tailwind nas telas. TanStack Router nas rotas, TanStack Query no estado remoto e Axios nas chamadas REST. MSW e Socket.IO exercitados em `foundation.spec.ts`. Playwright e Lighthouse executáveis a partir das configurações versionadas. |
| Fluxos principais funcionais | Cenários de catálogo, conta, carrinho e compra nos testes `catalog`, `stage4`, `stage5` e `stage6`. O [roteiro manual](HOMOLOGACAO.md) percorre a operação. |
| Compra confirmada pela simulação | O checkout e o recibo usam o estado retornado por `/api/orders/:id`. Os testes cobrem confirmação, recusa, pendência, timeout e recuperação idempotente. |
| Isolamento entre usuários | Testes de favoritos, sessão, carrinho, pedidos, histórico e descarte de evento Socket.IO da sessão anterior. |
| Eventos pelo protocolo Socket.IO | `foundation.spec.ts` verifica recebimento pelo cliente. Catálogo e checkout cobrem reconciliação REST, versões e reconexão. |
| E2E executável | `npm test` roda Chromium desktop e mobile, com relatório HTML, baselines e traces nos casos de falha. |

### Cobertura dos 12 grupos do §9

Os nomes abaixo correspondem a arquivos em `tests/e2e/`.

| Grupo | Cobertura |
| --- | --- |
| 1. Busca, filtros, ordenação, paginação e histórico | `catalog.spec.ts` |
| 2. Detalhe direto e NFT inexistente | `catalog.spec.ts`, `stage4.spec.ts` |
| 3. Cadastro, login, expiração, logout e troca de conta | `stage4.spec.ts`, `account-ux.spec.ts`, `stage6.spec.ts` |
| 4. Favoritos, falha de mutation e rollback | `stage4.spec.ts`, `stage5.spec.ts` |
| 5. Carrinho, quantidades, remoção, cupom e persistência | `stage6.spec.ts` |
| 6. Compra do catálogo ao recibo | `stage6.spec.ts` |
| 7. Recusa, cliques repetidos, timeout e idempotência | `stage6.spec.ts` |
| 8. Perfil, avatar, senha e carteiras com validação | `stage5.spec.ts` |
| 9. Mudanças via Socket.IO no checkout | `stage6.spec.ts` |
| 10. Duplicatas, versões antigas, interrupção e retomada | `catalog.spec.ts`, `stage6.spec.ts` |
| 11. Teclado, foco de diálogos e formulários | `account-ux.spec.ts`, `catalog.spec.ts`, `stage4.spec.ts` |
| 12. Skeleton, falha e nova tentativa | `catalog.spec.ts`, `stage4.spec.ts`, `stage6.spec.ts` |

### Seis omissões previstas do Playwright

| Projeto omitido | Teste | Motivo |
| --- | --- | --- |
| Mobile | Catálogo: capturas e foco da Home | A execução desktop percorre as quatro larguras. |
| Mobile | Detalhe e autenticação: capturas | A execução desktop percorre as quatro larguras. |
| Mobile | Perfil e carteiras: capturas | A execução desktop percorre as quatro larguras. |
| Mobile | Carrinho e pagamento: capturas | A execução desktop percorre as quatro larguras. |
| Mobile | Autenticação sobre a Home | O modal sobre a Home é desktop. O fluxo mobile é exercitado nos testes de conta. |
| Desktop | Dropdown mobile e rota ativa no dock | Os controles pertencem ao layout mobile. |

Os testes de baseline de Home, detalhe, carrinho e pagamento executam nos dois projetos Chromium. As seis omissões são condicionadas ao projeto e mantêm a cobertura dos 12 grupos.

## Relatórios de entrega

- Validação da versão candidata em um clone Git local temporário, com as alterações aprovadas ainda sem commit sobrepostas ao clone. `npm ci`, lint, typecheck e build demo passaram com Node.js 26.13.1 e npm 11.20.0. A geração Vite do build demo também passou com Node.js 24.22.3.
- Playwright 1.65.1 executado contra o preview do build demo, com Chromium desktop e mobile. Resultado de 106 aprovações, seis omissões previstas e oito baselines comparadas. A prova de fundação verificou a resposta REST do Service Worker e o evento Socket.IO após acesso direto e recarga. Os testes de checkout verificaram confirmação, reconexão e isolamento de pedidos.
- O relatório Playwright é entregue com `index.html` e seus anexos no mesmo diretório. Quando houver falha, preserve o trace em `test-results/`.
- O Lighthouse usa `npm run audit -- <url-do-build-demo>` para executar três medições por tela e perfil. Entregue os 12 pares HTML/JSON e `medians.json`. O JSON registra condições, versão e agente de usuário de cada execução.
- Mantenha os relatórios gerados separados do repositório. Inclua no Git as oito baselines Windows, a configuração Playwright, o script de auditoria, as fixtures, o worker do MSW, os assets usados pela aplicação e o lockfile. `design-reference/`, dependências, builds, relatórios, `.vercel/` e arquivos locais de ambiente são ignorados.
- Evidência de acessibilidade: teclado, foco, nomes acessíveis, mensagens dos formulários e anúncios de estados, além da nota Lighthouse. Testes manuais com leitores de tela seguem sem evidência.

| Build demo auditado | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home desktop | 98 | 100 | 100 | 100 | 1,189 s | 0,00014 | 0 ms |
| Home mobile | 92 | 100 | 100 | 100 | 3,295 s | 0 | 79,5 ms |
| Detalhe desktop | 99 | 100 | 100 | 100 | 0,867 s | 0,03795 | 0 ms |
| Detalhe mobile | 92 | 100 | 100 | 100 | 3,229 s | 0 | 80 ms |

Metas do desafio: 90 / 95 / 95 / 90. Medições de 28/11/2026 em Windows, Lighthouse 13.6.0 e Chromium Headless 159.0.8154.6, com o cenário padrão e o build demo. Os relatórios JSON incluem a configuração de throttling de cada perfil. A publicação deve ser homologada separadamente.

## Publicação após aprovação

1. Crie um repositório público vazio no GitHub. Confira o autor do commit e a conta vinculada à Vercel Hobby.
2. Revise e adicione apenas os arquivos aprovados, usando o inventário da entrega. Rode os comandos abaixo na raiz. Se o repositório já tiver origin, confira a URL antes do push.
3. Na Vercel Hobby, importe o repositório e use a raiz do projeto, a branch main e Node.js 24.x. O `vercel.json` define Vite, `npm ci`, build demo, pasta `dist` e fallback SPA. `.env.demo` habilita o MSW. Mantenha o cenário padrão e confira as configurações no log.
4. Após construir por HTTPS, abra Home, detalhe e `/fundacao` diretamente e recarregue. Confira o worker, REST e o evento Socket.IO. Execute compra até o recibo e o cenário de interrupção de pedido pendente. Verifique a troca de usuário, a ausência de chamadas de aplicação para localhost e a correspondência do commit com a versão publicada.
5. Envie a URL pública e o link do GitHub junto aos relatórios. Registre ambas as URLs e o SHA efetivamente verificado.

```sh
git status --short
# Adicione os arquivos aprovados do inventário com git add -- <arquivos>.
git diff --cached --check
git diff --cached --stat
git commit -m "feat: finalize Kurio Marketplace delivery"
git remote add origin https://github.com/CONTA/REPOSITORIO.git
git push -u origin main
```

A configuração e as verificações locais preparam a entrega do §12. A homologação por HTTPS e as URLs públicas dependem da autorização de publicação.
