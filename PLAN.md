# Plano de implementação

Prazo informado de 24 horas. As faixas abaixo são estimativas e incluem verificações. Cada etapa exige aprovação explícita antes de começar. Ao encerrá-la, atualize PROGRESS.md, apresente o relatório de AGENTS.md e aguarde nova aprovação.

## Critérios eliminatórios da seção 11

| Eliminatório | Evidência planejada |
| --- | --- |
| Ausência de uso efetivo da stack obrigatória | Demonstrar cada tecnologia da seção 2 em execução, nos fluxos, nos testes ou na auditoria |
| Fluxos principais apenas visuais | E2E de descoberta, compra e conta com operações verificadas via API simulada |
| Compra confirmada sem resposta da simulação | Recibo disponível somente após estado confirmado pelo simulador, inclusive após refresh ou reconexão |
| Exposição de dados entre usuários | E2E com dois usuários, expiração/logout, troca de conta e evento atrasado da sessão anterior |
| Eventos simulados diretamente na UI | E2E dispara cenário no MSW e observa a operação passando pelo socket.io-client |
| Ausência de testes E2E executáveis | Suite reproduzível com mocks, relatório HTML, traces de falhas e baselines versionadas |

A rubrica atribui 20 pontos a fidelidade/responsividade, 20 a fluxos/UX, 15 a integração/estado, 10 a tempo real, 10 a mocking, 10 a testes e 5 a cada um de acessibilidade, performance e arquitetura/documentação. O deploy público é obrigatório pela seção 12.

## Limites do escopo

A entrega usa APIs, autenticação, carteiras e pagamentos simulados. Blockchain, extensões de carteira, gateways reais, páginas editoriais, suporte, atividade, ofertas e downloads estão fora do escopo. Links externos e ações auxiliares devem comunicar seu comportamento sem indicar sucesso indevido.

## Etapas sequenciais e aceite

1. [x] **Ambiente e fundação técnica (0–3 h estimadas).** Confirmar runtime e dependências, preparar SPA, scripts, rotas, Query, Axios, Tailwind/shadcn, MSW, Playwright, Lighthouse e Vercel. **Aceite verificado:** instalação limpa, build, lint, typecheck, acesso direto e recarga, REST interceptado e evento Socket.IO em Chromium desktop e mobile. O usuário fornecerá referências do Figma e assets nas etapas de interface. O deploy público pertence à etapa 5.
2. [ ] **Catálogo, detalhe e conta (3–9 h).** Implementar início com destaques e catálogo, detalhe com galeria/edição/quantidade, cadastro/login/logout, sessão, favoritos com atualização otimista e rollback, perfil/avatar/senha e carteiras principal/secundária. **Aceite:** URL restaura busca/filtros/ordenação/página pelo histórico e refresh, filtro reseta página, resposta antiga não sobrescreve a atual, detalhe trata NFT ausente/edição indisponível/limites, e dados privados sobrevivem ao refresh e ficam isolados na troca de conta. Cobrir validações e erros previstos.
3. [ ] **Carrinho, pagamento e confirmação (9–16 h).** Implementar carrinho por NFT/edição, persistência e migração do visitante, cupom, totais e cotação. Implementar seleção de carteira/rede, conexão/recusa/desconexão, revisão, revalidação e nova confirmação se houver mudanças. Integrar eventos versionados e reconciliação com REST. **Aceite:** preço/estoque alterado atualiza catálogo, detalhe e carrinho e bloqueia cotação antiga. Clique repetido e timeout pós-criação recuperam o mesmo pedido. Refresh, expiração e reconexão recuperam pedido/contexto. Pagamento recusado preserva itens. Confirmação mostra snapshot com transação, itens, taxas e total e remove somente quantidades compradas.
4. [ ] **Fidelidade, acessibilidade e evidências (16–21 h).** Refinar todas as telas em 390, 768 e 1440 px, incluindo perfil, carteiras e confirmação em mobile. Exercitar cenários de falha, skeletons com shimmer e redução de movimento, zoom, teclado, foco e feedback acessível. **Aceite:** executar os 12 cenários E2E da seção 9 em suíte isolada, com fluxos principais no Chromium desktop/mobile, snapshots de início, detalhe, carrinho e pagamento, relatório HTML e traces de falha. Auditar início e detalhe em mobile e desktop com três medições por combinação e mediana por categoria. Metas Performance ≥90, Accessibility ≥95, Best Practices ≥95 e SEO ≥90. Entregar configuração versionada, HTML/JSON, LCP, CLS, TBT, versões, condições e causas de desvios.
5. [ ] **Publicação e entrega (21–24 h).** Validar checkout limpo, scripts, docs, assets, mocks, fixtures, lockfile e evidências. **Aceite:** enviar links do repositório e da aplicação pública, confirmar correspondência com o código entregue, deep link, refresh, mocks e tempo real publicados. README cobre setup, variáveis, credenciais fictícias, seleção/reset, comandos e reprodução de falhas. Documentação cobre REST, eventos, sessão, carrinho, cache, reconciliação, limitações e desvios do Figma.

## Etapa 6 — referências mobile e critérios de aceite

Estas verificações integram a etapa de carrinho, pagamento e confirmação, item 3 do cronograma acima. A execução aguarda aprovação explícita.

- **Home mobile.** No início da etapa, comparar a Home atual com o frame original `Mobile / Início` fornecido como referência. Conferir proporções, espaçamentos, composição do Hero, abas, posição do badge RARO, cards e menu inferior. Registrar as diferenças com capturas na mesma largura do frame. Preservar os fluxos existentes e verificar por regressão qualquer ajuste visual aprovado.
- **Pagamento mobile.** Usar obrigatoriamente o frame original `Mobile / Pagamento` como referência. Preservar o cabeçalho com botão de voltar, a seção `Carteira conectada`, a ação `Trocar carteira`, os cards das carteiras cadastradas, a seleção de uma carteira por vez com radio buttons e os provedores WalletConnect, MetaMask e Coinbase Wallet. Manter o botão `Confirmar compra` na região inferior e conferir cores, tipografia, arredondamentos e espaçamentos contra o frame.
- **Dados e simulação.** Reutilizar os contratos e as carteiras da etapa 5 vinculados à conta autenticada. Exibir o total dinâmico retornado pela API simulada e reaproveitar o fluxo de revalidação da cotação previsto no checkout. Simular todas as conexões e operações financeiras.
- **Dock mobile.** O ícone de casa deve levar à Home a partir de perfil, favoritos, carteiras e qualquer tela que exiba o dock. O destaque acompanha a rota atual. A casa fica ativa somente na Home.
- **Menu da conta e favoritos no mobile.** Substituir as opções em linhas por um dropdown compacto com `Dados do perfil`, `Carteiras` e `Lista de interesse`. Mostrar a opção correspondente à rota atual. Ao escolher uma opção, navegar e fechar o dropdown. Manter o menu lateral no desktop. Preservar ícones, espaçamentos, foco visível, operação por teclado e toque e os padrões do Design System. Conferir as margens laterais dos textos e cards de favoritos.
- **Validação da navegação.** Verificar no Playwright mobile o retorno à Home pelo dock a partir de cada seção da conta e das demais telas que o exibem, o destaque da rota ativa e a navegação e o fechamento do dropdown. Conferir as margens de favoritos nas capturas mobile. Incluir essas verificações na rodada de regressão da etapa, mantendo a implementação do fluxo de compra na sequência prevista.
- **Evidências.** Registrar capturas comparativas e verificar no Playwright mobile a navegação de volta, a troca de carteira, a seleção exclusiva, a atualização do total pela API e a confirmação condicionada à resposta do simulador. Usar as regressões da Home para verificar que os fluxos existentes continuam funcionando.

## Dependências e cobertura de testes

- Figma, fontes e assets orientam a composição. Mocks determinísticos e contratos tipados sustentam UI, testes e build público.
- Conta/sessão e carrinho de visitante sustentam merge após login. Sessão e carteiras sustentam pagamento. Cotação e pedido idempotente sustentam confirmação. REST e Socket.IO precisam compartilhar estado e versões.
- Playwright cobre descoberta/URL, detalhe/404, sessão/troca de usuário, favoritos/rollback, carrinho/cupom, compra/recibo, recusa/timeout/duplicidade, perfil/carteiras, alteração de preço/estoque via socket, eventos antigos/duplicados/reconexão, teclado/foco/validação e skeletons/falha/retry.
- Auditoria depende do build otimizado e cenário padrão com assets reais da entrega. Publicação depende de acesso à hospedagem e repositório. Se prazo ou acesso ameaçar um aceite, registrar o impacto e solicitar decisão preservando o escopo oficial.

## Etapa 7 — fechamento e homologação

- [x] Cupons demonstrativos, limpeza de filtros e apresentação complementar de moeda por rede.
- [x] Otimização das 15 imagens e carregamento sob demanda das rotas de conta e compra.
- [x] Baselines iniciais de Home, detalhe, carrinho e pagamento no Chromium desktop e mobile.
- [x] Executar regressão de compra, reconexão e isolamento de eventos entre sessões.
- [x] Verificar as metas Lighthouse, a instalação limpa e as evidências automatizadas de acessibilidade. A conferência manual com tecnologia assistiva segue pendente.
- [ ] Homologação manual, consolidação e publicação após autorizações específicas.
