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
