# Progresso e pendências

## Revisão documental concluída

- CHALLENGE.md oficial lido integralmente e seção 11 conferida. Os seis eliminatórios e a rubrica foram registrados em PLAN.md.
- AGENTS.md, PLAN.md, PROGRESS.md e ARCHITECTURE.md revisados para os fluxos completos de descoberta, compra e conta, com aprovação explícita antes de cada etapa e relatório ao final.
- O setup, a implementação e a publicação aguardam autorizações por etapa. As evidências desta revisão são leitura, conferência documental e verificação do hash do enunciado.

## Ambiente e acessos pendentes

- Na verificação anterior, Git 2.56.1.windows.1 foi localizado e a pasta não foi reconhecida como repositório. Node/npm não foram resolvidos no terminal. O PATH do processo continha entradas do NVM, com acesso negado na inspeção em AppData. Versões do runtime e situação do repositório aguardam nova validação em etapa autorizada.
- O enunciado local referencia o Figma sem incluir URL. Obter acesso ao arquivo, frames e assets. Confirmar acesso ao repositório e provedor de deploy para a entrega pública.
- Confirmar compatibilidade da stack, disponibilidade de Chromium e execução Lighthouse quando a etapa de ambiente for aprovada.

## Riscos prioritários

| Risco | Validação ou mitigação planejada |
| --- | --- |
| Prazo de 24 h e escopo completo | Validar cedo transporte, sessão e pedido. Registrar desvios de prazo e pedir decisão antes de mudar etapa ou escopo |
| Socket.IO via MSW e comportamento no deploy | Provar handshake e evento na fundação. Validar reconexão, eventos antigos/duplicados e recuperação no ambiente publicado |
| Compra duplicada, cotação vencida ou falsa confirmação | Contratos de idempotência, revalidação, estados terminais, snapshot e testes de timeout após criação |
| Dados vazando na troca de usuário | Isolar store, cache e subscriptions e testar atrasos com duas contas |
| Fidelidade, regressão visual e nota Lighthouse | Obter Figma e assets cedo, estabilizar fixtures e viewports e reservar tempo para auditorias e correções |

## Próxima etapa proposta

Ambiente, Figma e fundação. Aguarda aprovação explícita. Registrar ao fim de cada etapa versões, comandos, resultados, evidências, problemas e decisões pendentes conforme AGENTS.md.

## Fundação técnica — validação do ambiente

- Fundação autorizada. Figma restrito por orientação do usuário. As referências e os assets serão fornecidos nas etapas de interface.
- `git status --short --branch` confirmou repositório na branch `main` e sem alterações na abertura desta etapa. `git --version` retornou `2.56.1.windows.1`.
- O usuário confirmou Node.js v26.13.1 e npm 11.20.0 no terminal integrado do VS Code. Neste PowerShell, `Get-Command`, `node --version` e `npm.cmd --version` não localizaram os executáveis. O pedido pontual para verificar o NVM existente fora do sandbox foi recusado.
- A documentação indica compatibilidade inicial do Node 26 com Vite e Playwright. A conferência de engines e dependências pares das versões que serão instaladas segue pendente.
- Etapa bloqueada na validação do ambiente. Nenhuma dependência instalada. Build, lint, typecheck, execução local e teste E2E seguem pendentes. Retomar a mesma etapa quando houver acesso ao Node e npm já instalados.

## Fundação técnica — implementação e evidências

- O acesso pontual fora do sandbox confirmou Node.js 26.13.1, npm 11.20.0 e Git 2.56.1.windows.1. O NVM expõe npm.exe. O PATH foi ajustado apenas no processo de verificação, sem mudanças no sistema. A preparação local gerou package-lock.json. O arquivo está pronto para versionamento após aprovação de commit.
- Versões principais instaladas: React/React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.0, TanStack Router 1.170.46, TanStack Query 5.108.4, Axios 1.21.1, Socket.IO Client 4.8.4, MSW 2.15.0, binding Socket.IO 0.2.0, Tailwind CSS 4.3.5, CLI shadcn 4.23.1, Playwright 1.65.1, Lighthouse 13.6.0, Zod 4.6.7, React Hook Form 7.92.0, Decimal.js 10.6.0, ESLint 10.16.0 e Prettier 3.10.1. O lockfile registra a árvore completa.
- npm ci --engine-strict, npm run lint, npm run typecheck e npm run build -- --mode demo passaram. O build avisou sobre um chunk de inicialização de 518,56 kB minificado. O npm emitiu aviso sobre a política de scripts do postinstall do MSW. O worker foi gerado pelo comando explícito npm exec -- msw init public --save.
- npm test passou com dois casos (Chromium desktop e mobile). A resposta REST foi identificada pelo navegador como proveniente do Service Worker. O teste observou a resposta do evento Socket.IO e a soma decimal 0.1 + 0.2 = 0.3, com acesso direto à rota e recarga. A primeira execução encontrou incompatibilidade na correspondência da URL, corrigida ao alinhar o handler à normalização feita pelo MSW 2.15.0. Relatório em playwright-report/index.html.
- Vercel configurada para saída estática e build demo. Figma, implementação de domínios e publicação são etapas futuras. Nenhum commit realizado.
- Próxima etapa proposta: Catálogo, detalhe e conta, mediante aprovação explícita e com referências visuais fornecidas pelo usuário.

- npm run audit validou a configuração do Lighthouse no preview local do build demo em /fundacao. A rota respondeu HTTP 200 e os relatórios foram gerados em lighthouse-report/foundation.html e lighthouse-report/foundation.json. A auditoria oficial das telas de início e detalhe ocorrerá na etapa prevista no PLAN.md.
