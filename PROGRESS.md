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

## Etapa 3.1 — auditoria visual, inventário e contratos propostos

- Revisados 9 frames desktop, 6 mobile e 47 assets locais. Verificações de PNG, XML SVG, dimensões, alfa, SHA-256, duplicidades e exclusão Git das referências registradas em AUDITORIA-3.1.md.
- Identificados três grupos de arquivos idênticos e divergências de arte, tokens de NFT, edições e valores entre frames. As propostas de fonte canônica, contratos, galeria e fixtures aguardam aprovação.
- Próxima etapa proposta: 3.2, com contratos, store e fixtures de catálogo/detalhe e limites de interface a confirmar. Aguarda autorização explícita.

## Etapa 3.2 — Design System, catálogo e Home

- Implementados tokens Kurio, Roboto Mono local 5.3.0, Home responsiva e infraestrutura de catálogo/detalhe com REST, MSW e Socket.IO. O seed preserva os nove IDs originais e inclui 9 registros fictícios (10 no cenário partial).
- npm run lint, npm run typecheck e npm run build -- --mode demo passaram. O build informou chunk de 502,65 kB minificado (163,15 kB gzip).
- npm test -- --workers=2: 13 passaram, 1 omitido intencionalmente para não duplicar as capturas. Cobertura inclui REST/404/400, busca, combinação de filtros, ordenação, página parcial, recarga e histórico, falha e recuperação, resposta obsoleta, atualização Socket.IO, repetição, versão antiga e reconexão.
- Capturas de 390, 414, 768 e 1440 px anexadas ao relatório playwright-report/index.html. Imagens visíveis decodificadas, largura sem overflow e foco/restauração do drawer conferidos. A comparação visual foi manual. Auditoria Lighthouse formal e regressão por baseline seguem para as etapas previstas.
- A política de preço ao esgotar a edição padrão segue pendente. Próxima proposta: interface completa do detalhe, mediante OK explícito. Nenhum commit.

## Etapa 3.2 — revisão visual e funcional da Home

- Rodapé e Diário da Cunhagem revisados a partir dos recortes desktop do Figma. Restaurados textos, proporções, metadados, contatos, divisórias, círculos W/C/D, ícones sociais originais e carteiras. Campo de newsletter e Enviar são desabilitados. Ler mais é apenas visual.
- Hero alterna Emerald Ape, Neon Vessel e Sage Nomad em loop a cada 6 s, com transição de 400 ms, seleção manual e pausa por foco, ponteiro ou controle explícito. Movimento reduzido desabilita o avanço inicial e a animação. Sem export dedicado de Neon para o Hero mobile, foi usado o PNG de catálogo correspondente.
- npm run lint, npm run typecheck, npm run build -- --mode demo e npm test -- --workers=2 concluídos. Playwright: 21 passaram, 1 execução omitida para evitar duplicação de capturas. O servidor de teste usa porta própria com bypass do lock Vite para coexistir com a sessão de desenvolvimento existente. O build manteve aviso de tamanho do bundle (505,69 kB minificado).
- Aviso de catálogo com NFTs renderizados não reproduzido. A falha de rede simulada exibiu o erro e a tentativa seguinte restaurou os cards sem a mensagem nos projetos desktop e mobile. Infraestrutura e contratos preservados.
- Evidências em playwright-report/index.html e test-results: Home em 390, 414, 768 e 1440 px e rodapé nas três larguras compactas. Comparação visual manual com os frames de 414 e 1440 px. As demais larguras são adaptações.
- Aguardando aprovação definitiva da etapa 3.2. Nenhum commit realizado.

## Etapa 3.2 — ajustes finais de interação e catálogo

- Hero com controles de 44 × 44 px, indicadores visuais de 9 px, pausa independente e sobreposição de Sage alinhada à arte de Emerald no frame mobile. Setas originais incorporadas ao CTA, à paginação e aos seletores. O inventário registra a seta para baixo ainda presente em icons/desktop.
- Paginação anterior/próxima com limites, estado desabilitado e URL preservada. Interações centralizadas em CSS com escalas aprovadas no hover e feedback sem escala no toque.
- Reproduzida a mensagem de erro original com nove cards em cache ao forçar falha de revalidação via retorno de foco. A condição isError tratava da mesma forma falha inicial e refetch. A interface agora distingue isRefetchError, preserva os cards e oferece nova tentativa. Contratos, MSW e configuração da Query preservados. O gatilho exato da captura original não foi identificado.
- Lint, typecheck, build demo e suíte Playwright passaram, com 27 testes e 1 execução omitida para evitar capturas duplicadas. Verificados os três slides nos dois projetos, setas, cache, recuperação, hover/toque, assets renderizados e ausência de overflow nas quatro larguras. Capturas em playwright-report/index.html. Build com aviso de chunk de 506,50 kB minificado.
- Aguardando aprovação definitiva da etapa 3.2. Nenhum commit realizado.

## Etapa 3.2 — ajuste pontual dos banners promocionais

- Conferidos os textos e o alinhamento no frame desktop. Os dois botões Explorar usam o SVG original de seta à direita e o estilo de interação do Design System. A segunda descrição usa o trecho visível no frame, que termina em “que definem a”. Os banners permanecem fora da composição mobile conforme a referência local.
- Lint, typecheck e build demo passaram. Playwright: 29 passaram e 1 execução omitida para evitar capturas duplicadas. O relatório inclui a captura dos banners desktop, a verificação da seta e do destino dos links e a conferência do recorte mobile. Build com aviso de chunk de 506,71 kB minificado.
- Ajuste restrito aos banners, teste e registro de progresso. Etapa 4 aguarda autorização.

## Etapa 4 — detalhe do NFT, autenticação e favoritos

- Substituída a rota mínima pelo detalhe responsivo com galeria de assets disponíveis, preço por edição, quantidade limitada por estoque e limite de compra, atualização REST após nft.updated, recuperação de falha e NFTs relacionados. A ação de compra permanece desabilitada. A substituição automática do preço do catálogo continua pendente.
- Implementados login e cadastro por API simulada, overlays desktop, telas mobile, validação de formulário e retorno ao contexto com retomada da intenção de favorito. A sessão tem duração de 30 minutos e persiste por aba. A simulação usa verificadores PBKDF2 e expõe apenas o usuário público e a sessão.
- Favoritos privados sincronizados entre Home e detalhe, com operações REST, atualização otimista, rollback e isolamento por usuário e sessão. Logout, expiração e substituição cancelam operações e removem cache privado. Foram exercitados 401, cadastro duplicado, falhas de adição e remoção e leitura atrasada com troca de conta.
- npm run lint, npm run typecheck, npm run build -- --mode demo e npm test -- --workers=2 passaram na rodada final. Playwright: 42 passaram e 2 execuções de captura foram omitidas para evitar repetição. Na primeira rodada, a preparação do cenário de resposta atrasada fazia a chamada antes do worker estar pronto e recebia 404. O teste agora espera a aplicação inicializar.
- Doze capturas de detalhe, login e cadastro em 390, 414, 768 e 1440 px foram anexadas ao relatório playwright-report/index.html. A suíte verificou a largura do documento nesses viewports. O build mantém aviso de chunk de 525,67 kB minificado.
- Aguardando aprovação da etapa e autorização para qualquer commit. Perfil, carteiras, carrinho e checkout continuam fora desta entrega.

## Etapa 4 — revisão de UX

- Removido o controle de pausa ao lado dos três indicadores. A ação continua acessível ao receber foco por teclado. Foram mantidos o avanço automático, as transições, a pausa por hover/foco e o movimento reduzido.
- Newsletter demonstrativa valida preenchimento e formato, limpa o campo e anuncia a confirmação sem persistir o e-mail. O cadastro confirmado usa o mesmo componente e o primeiro nome da resposta da API. As notificações fecham manualmente ou após 4 s e ficam acima do dock mobile. Login comum e falha de cadastro não exibem boas-vindas.
- O menu da conta abre por mouse, teclado ou toque. Meu perfil permanece indisponível. Sair abre uma confirmação com foco em Cancelar e devolve o foco ao controle de conta. O logout confirmado reutiliza a API e a limpeza de sessão já implementadas.
- Causa raiz da mudança de NFTs: as rotas de login/cadastro desmontavam a Home e criavam um fundo separado com substituição de capas por authBackdrop. A remontagem reiniciava o Hero. A rota raiz agora mantém a mesma instância e consulta, sem substituições de imagem, preservando seleção, parâmetros, rolagem e slide. A pausa durante a autenticação atua apenas no avanço do Hero. Os contratos, as revalidações e o Socket.IO permanecem ativos.
- Lint, typecheck, build demo, git diff --check e Playwright passaram. Suíte completa: 49 passaram, 3 execuções omitidas por duplicação de captura ou cenário exclusivo desktop. A regressão cobre newsletter, notificações, menu, logout, conservação da Home e favoritos após troca de sessão. Relatório em playwright-report/index.html. O Vite emitiu aviso de chunk de 529,79 kB.
- Aguardando aprovação definitiva da etapa 4. Nenhum commit ou push.

## Etapa 4 — revisão final do detalhe

- Corrigidos o recorte da descrição e a ocultação da rede no mobile. As fixtures incluem avaliação e atributos somente para Emerald Ape. Ivory Baron e os demais registros exibem estados explícitos quando esses campos estão ausentes.
- A galeria de Emerald replica os quatro espaços do frame com a mesma arte exportada. NFTs com uma única arte disponível mostram uma miniatura. A seleção é vertical no desktop e horizontal no mobile. Abas e área de compra ganharam espaçamento e divisórias. Compra permanece indisponível.
- Mais desta coleção usava apenas cinco itens e ocultava os estados de erro ou vazio. Agora agrupa os resultados da API, exclui o NFT atual e exibe navegação e recuperação de erro. Os ícones sociais receberam feedback visual sem destinos externos.
- Lint, typecheck, build demo e git diff --check passaram. Playwright: 51 passaram e 3 omitidos por duplicação ou cenário exclusivo desktop. Evidências no relatório, com capturas em 390, 414, 768 e 1440 px. Build com aviso de chunk de 531,26 kB minificado.
- Aguardando aprovação definitiva da etapa 4. Nenhum commit ou push.

## Etapa 5 — perfil do colecionador, carteiras e favoritos

- A etapa 4 foi consolidada no commit `18c544a`. O único arquivo pendente antes da etapa 5 era `public/assets/banners/mobile/sage-nomad-banner-3.png`.
- Perfil protegido com edição de nome, avatar e senha. A API simulada verifica a senha atual e guarda somente o verificador com salt. Carteiras principal e secundária têm inclusão, edição e remoção confirmada. A duplicidade usa rede e endereço normalizado.
- Dados simulados da conta persistem em `localStorage`, com migração do armazenamento anterior. A sessão continua com expiração e isolamento por aba. Consultas e mutações privadas são vinculadas à conta e à sessão.
- A lista de favoritos usa os IDs da conta e reaproveita os cards do catálogo. O acesso pelo dock preserva o retorno após autenticação. Ajustados o badge RARO, o contraste da miniatura selecionada e o banner mobile de Sage Nomad.
- A validação de carteiras verifica o formato das redes suportadas. A confirmação de propriedade permanece fora da simulação. A ação visual de usar a mesma carteira da referência ficou pendente para preservar a regra aprovada de duplicidade.
- Lint, typecheck, build demo e `git diff --check` passaram. Playwright completo em Chromium desktop e mobile: 62 passaram e 4 foram omitidos por duplicação de capturas ou cenário exclusivo desktop. Os testes cobrem perfil, senha, avatar, carteiras, favoritos, isolamento, expiração, migração, falhas e recuperação. O build emitiu aviso de chunk principal com 548,03 kB minificados.
- O relatório `playwright-report/index.html` contém oito capturas de perfil e carteiras em 390, 414, 768 e 1440 px e evidências dos ajustes da Home e do detalhe.
- Aguardando aprovação da etapa 5 e autorização para seu commit. Etapa 6 ainda não iniciada.

## Etapa 6 — carrinho, pagamento e confirmação

- Carrinho por NFT e edição com persistência, migração do visitante após login, ajuste de quantidade, remoção, cupons e totais da API simulada. Alterações de catálogo via Socket.IO atualizam a cotação e bloqueiam itens indisponíveis.
- Pagamento protegido usa carteiras da conta, seleção individual de carteira e de provedor, troca de carteira e revisão da cotação. Pedidos usam chave de idempotência e guardam o snapshot. A rota de pedido recupera pendência, confirmação ou recusa pela API.
- O dock leva à Home de outras rotas e sinaliza a seção ativa. A conta mobile usa dropdown e o conteúdo de favoritos tem margens laterais.
- Comparação da Home em 414 px registrada em ARCHITECTURE.md. Pagamento mobile segue o frame local. O resumo inclui as linhas de valores e os dados do coletor exigidos no desafio.
- A rodada focada passou com 25 testes e 3 omissões previstas. Foram geradas capturas de carrinho e pagamento em 390, 414, 768 e 1440 px. Build demo com aviso de chunk maior que 500 kB.
- Validação final: lint, typecheck, build demo e git diff --check passaram. Playwright completo: 72 passaram e 6 foram omitidos por duplicação de capturas ou por execução exclusiva de um viewport. Relatório em playwright-report/index.html.
- A evidência visual desta etapa são capturas anexadas ao relatório. Ainda faltam baselines versionadas e um teste específico de desconexão durante pedido pendente. A etapa segue para revisão do usuário.

## Etapa 6 — revisão do perfil e carrinho

- Restaurado o menu lateral desktop na ordem do frame, com ícones originais, destaque lateral da rota ativa e divisória antes de Sair. O logout reutiliza o diálogo existente. As quatro opções auxiliares estão desabilitadas e identificadas como indisponíveis. O dropdown mobile foi preservado.
- O badge de carrinho deriva a soma das quantidades da consulta TanStack Query compartilhada, com chaves separadas por conta e sessão e ocultação quando vazio.
- Causa reproduzida em desktop e mobile: um HTTP 503 durante a revalidação acionava o mesmo aviso da falha inicial via isError, embora o TanStack Query mantivesse os itens e valores anteriores. O aviso agora distingue o erro de revalidação e o carrinho bloqueia o avanço até recuperar a cotação. O pagamento mantém revalidação antes de criar o pedido.
- Lint, typecheck, build demo e git diff --check passaram. Playwright completo: 74 passaram e 6 omissões previstas. O relatório contém as capturas atualizadas de perfil e carrinho. O build manteve o aviso de chunk acima de 500 kB.

## Complementação do catálogo — revisão autorizada

- A fixture padrão passa a conter 24 NFTs, com os nove originais do Figma preservados e 15 personagens novos. A primeira página continua seguindo a ordenação por data da API. O cenário partial mantém os 19 registros anteriores.
- Os novos itens cobrem as nove categorias, com cinco registros por rede. Edições, preços em ETH, limites, estoques, datas, raridade, destaques, descrições e atributos são fixos na fixture. Kong Iron Fist usa o asset corrigido, Kongfan usa o token e o arquivo #408, e What Hero segue o nome do asset #415.
- A leitura de snapshots do catálogo conserva atualizações de IDs que continuam na fixture e incorpora os novos registros. As validações de compra existentes bloqueiam as duas edições esgotadas de Freykong na interface e na API.
- Validação final em Chromium desktop e mobile: 78 testes passaram e 6 omissões foram previstas. Lint, typecheck, build demo e git diff --check passaram. O relatório Playwright inclui a ordem dos originais, filtros com 2, 1 e 0 resultados, paginação 9/9/6 e HTTP 409 para ambas as edições de Freykong. O build manteve o aviso de chunk acima de 500 kB.

## Etapa 7 — homologação local

- Adicionados Limpar filtros, cupons KURIO10, GENESIS20 e EXPIRED10 e equivalências demonstrativas de POL/SOL. O estado da URL e a cotação canônica em ETH foram preservados. O reset limpa também tentativas de checkout desta aba.
- Conferidas as nove capturas desktop contra os frames locais e as seis referências mobile disponíveis contra as capturas de 414 px. O relatório inclui 390, 414, 768 e 1440 px e oito baselines de Home, detalhe, carrinho e pagamento, separadas por viewport no Chromium para Windows.
- Permanecem diferenças visuais no resumo do carrinho, na organização do formulário desktop de pagamento e na composição do recibo. A comparação de Home, detalhe, autenticação, perfil e carteiras mostrou composição equivalente com diferenças de espaçamento, rótulos e estados. Os frames restritos permanecem locais.
- As imagens dos 15 NFTs agora são servidas como WebP a 960 px. Os arquivos usados pela interface caíram de 42.614.620 para 3.196.628 bytes. O maior chunk do build caiu de 562,52 kB para aproximadamente 472 kB. A inicialização do MSW permanece anterior ao carregamento do cliente Socket.IO.
- Criado HOMOLOGACAO.md com contas e carteiras fictícias, cupons, catálogo, roteiro de compra, falhas, expiração, reconexão e reset. A configuração Vercel usa build demo e fallback SPA. O preview local está em http://127.0.0.1:4175/.
- Instalação em cópia temporária com npm ci. Nessa cópia, lint, typecheck, build demo e Playwright passaram. A suíte registrou 96 testes aprovados e 6 omissões por escopo de viewport ou duplicação de capturas. As oito baselines foram comparadas sem regeneração na rodada final.
- Os E2E demonstram isolamento de carrinhos e pedidos entre contas, HTTP 404 para pedido de outro usuário, fusão do visitante, idempotência e conflito, reconexão durante a pendência, recusa, timeout, revalidação, reset, preservação de itens não comprados e imutabilidade do recibo. O descarte de um evento de pedido da sessão anterior permanece sem cenário E2E dedicado.
- A validação local confirmou fallback de rota e artefatos MSW. As credenciais encontradas são demonstrativas e o lockfile segue versionado. O remoto Git ainda não está configurado.
- Auditoria oficial concluída em Windows, Lighthouse 13.6.0 e Chromium 159, no preview do build demo. Foram três rodadas por combinação. Medianas de Performance/Acessibilidade/Boas práticas/SEO: Home desktop 98/98/100/100, Home mobile 88/98/100/100, detalhe desktop 99/100/100/100, detalhe mobile 92/100/100/100.
- LCP/CLS/TBT das mesmas combinações: 1,129 s / 0,00014 / 0 ms, 3,659 s / 0 / 142,5 ms, 0,827 s / 0,03795 / 0 ms e 3,237 s / 0 / 108 ms. A Home mobile ficou abaixo da meta 90. O Hero é o elemento LCP e a inicialização do MSW e do runtime React contribui para o tempo de execução. A divisão dos chunks e o preload do fundo mobile reduziram o maior chunk e o TBT, mas a mediana da Home mobile ficou em 88.
- O maior chunk final mede 472,16 kB e o conjunto de JavaScript minificado mede 1.184,21 kB. Os relatórios oficiais HTML/JSON e as medianas estão em lighthouse-report/. O relatório Playwright final está em playwright-report/index.html.
- Homologação local aberta. Permanecem para fechamento a meta de performance da Home mobile, a auditoria manual com tecnologia assistiva, as diferenças visuais registradas e a verificação no deploy público quando autorizada.

## Etapa 7 — rodada final de performance, isolamento e acessibilidade

- O LCP da Home mobile é o fundo do Hero. A última tentativa com importação paralela da aplicação e do MSW manteve Boas práticas em 100, mas elevou o LCP mediano para 4,287 s. A inicialização em sequência foi restaurada. Somente a assinatura de catálogo carrega o cliente Socket.IO sob demanda, após a montagem. Fixtures do catálogo são inicializadas quando a API começa a usá-las.
- A imagem do fundo do Hero mobile ganhou uma derivada WebP sem perdas de 89.256 bytes, em lugar de 107.244 bytes na entrega inicial. A igualdade dos pixels RGBA foi verificada. As imagens secundárias do carrossel são carregadas após o início da renderização ou quando o usuário interage.
- A auditoria anterior identificou hierarquia de títulos e nomes de links divergentes do texto visível. O catálogo ganhou título de seção e os links usam o conteúdo visível como nome. O formulário associa a mensagem de erro aos dois campos. O pedido anuncia pendência, recusa e confirmação em região de status.
- A regressão de Socket.IO conclui um pedido, faz logout pelo diálogo, cria pedido com outra conta e injeta um envelope antigo na conexão atual. Verifica a entrega do envelope, a ausência de consulta disparada para o pedido antigo, o 404 na tentativa direta e o funcionamento do pedido atual. A injeção de teste contém apenas ID, versão e identificador de evento.
- A conferência de acessibilidade usa a árvore acessível do Chromium, teclado, foco, diálogos e Lighthouse. Leituras manuais com tecnologia assistiva ficam fora da evidência desta rodada.
- Nova auditoria em build demo com três medições por tela e perfil. Medianas de Performance/Acessibilidade/Boas práticas/SEO: Home desktop 98/100/100/100, Home mobile 92/100/100/100, detalhe desktop 99/100/100/100 e detalhe mobile 93/100/100/100. As três notas da Home mobile foram 93, 92 e 92. A meta de 90 foi atingida.
- LCP/CLS/TBT das mesmas combinações: 1,155 s / 0,00014 / 0 ms, 3,268 s / 0 / 71 ms, 0,823 s / 0,03795 / 0 ms e 3,202 s / 0 / 62,72 ms. O LCP da Home mobile caiu de 3,659 s para 3,268 s e o TBT de 142,5 ms para 71 ms. Nenhuma mudança nas fontes foi necessária. O relatório de rede indica o uso inicial da variante latina da Roboto Mono.
- A regressão final em Chromium desktop e mobile registrou 100 testes aprovados, 6 omissões previstas e nenhuma falha. As oito baselines originais passaram sem regeneração. Lint, typecheck, build demo e git diff --check passaram. O preview local segue disponível na porta 4175 para homologação.

## Revisão final do checkout e recibo

- O primeiro clique cria o pedido quando a API devolve a mesma cotação exibida inicialmente. Se a revisão mudar, o checkout explica a alteração e pede nova confirmação. A criação continua idempotente e sujeita à validação de revisão, titularidade, rede e estoque no mock.
- O recibo usa a composição do frame desktop Confirmação de Pedido, adaptada ao mobile. Itens, quantidades, imagens, valores, provedor e rede vêm do snapshot do pedido. O mock retorna a data simulada de confirmação e recupera essa data dos registros anteriores. O CTA revela o identificador local da transação simulada.
- Lint, typecheck, build demo e regressão completa passaram com 100 testes aprovados, seis omissões previstas e oito baselines preservadas. Após o ajuste final de espaçamento da faixa de transação, o build e o cenário de compra nominal passaram novamente nos dois projetos Chromium. Capturas da confirmação em 390, 414, 768 e 1440 px estão no relatório playwright-report/recibo/index.html.

## Ajustes de experiência após homologação

- Carteiras exibem saldo demonstrativo por rede. O mock preserva o saldo inicial por conta e identidade de endereço. Pedidos confirmados debitam o saldo por meio do snapshot persistido. A API valida provedor e saldo na criação, e revalida o saldo na efetivação da compra.
- O checkout seleciona a carteira principal compatível e usa seu provedor cadastrado. Exibe cotação em moeda nativa e equivalente em ETH. O carrinho aceita vários tipos de rede e orienta a separar a compra quando necessário.
- Transações e Meus NFTs consultam rotas REST privadas. A coleção soma quantidades por NFT e edição a partir dos pedidos confirmados. Criadores e Aprenda usam conteúdo estático e os assets locais.
- A primeira rodada focada registrou 32 testes aprovados e duas omissões previstas. Ela comprovou débitos em ETH, POL e SOL, reenvio idempotente, histórico, coleção, saldo insuficiente e navegação institucional.
- A regressão integral aprovou 106 testes e manteve seis omissões previstas. As baselines foram comparadas após a atualização esperada do pagamento. A API registrou pedidos confirmados em ETH, POL e SOL, respondeu 422 com INSUFFICIENT_FUNDS para saldo insuficiente e preservou 100 ETH após a recusa. Ana e Caio viram históricos e coleções separados.
- As 12 medições Lighthouse da Home e do detalhe ficaram acima das metas. Medianas de Performance: Home desktop 98, mobile 92, detalhe desktop 99, mobile 92. Acessibilidade, Boas Práticas e SEO marcaram 100 nas quatro combinações.
- Após ajustar o rótulo e o anúncio de desconexão, lint, typecheck, build demo, git diff --check e a rodada focada de checkout passaram. A rodada focada teve cinco aprovações e uma omissão prevista, com capturas atualizadas do pagamento. O preview segue local.

## Preparação de publicação

- README orientado à avaliação, roteiro de homologação atualizado e matriz de critérios, cobertura, omissões e publicação documentada em ENTREGA.md. O CHALLENGE.md foi preservado.
- Em um clone Git local temporário com os arquivos candidatos sobrepostos, passaram npm ci, lint, typecheck e build demo no Node.js 26.13.1. O build Vite demo também passou no Node.js 24.22.3. Playwright contra o build demo aprovou 106 testes, com seis omissões previstas e oito baselines comparadas.
- A configuração Vercel usa npm ci e mantém build demo e fallback SPA. MSW e Socket.IO passaram no preview em ambos os projetos Chromium. O frontend resolve o transporte pela origem. O checkout nominal, a reconexão e o isolamento de pedidos passaram.
- O pacote de evidências fica em delivery-artifacts/, ignorado pelo Git, com relatório Playwright, Lighthouse e inventário de arquivos. A aprovação para commit, push e deploy e a homologação por HTTPS permanecem pendentes.

## Compatibilidade da Home com Safari

- Comparação com a captura de um iPhone real e o frame Mobile / Início. No WebKit a 393 px, o Grid interno deixava a arte ultrapassar a largura da coluna. A trilha interna agora tem mínimo zero e a arte fica contida, com a proporção e o escalonamento preservados.
- Ajustes de espaçamento nas abas, tamanho visual dos favoritos com área de toque preservada e suporte às áreas seguras no dock. Apenas a baseline da Home mobile foi atualizada após inspeção do diff.
- Lint, typecheck, build demo e regressão passaram. Playwright registrou 120 aprovações e seis omissões previstas, incluindo a matriz WebKit e Chromium em 375, 390, 393, 414, 430, 768 e 1440 px. Evidências em delivery-artifacts/safari-comparacao/. Safari e WhatsApp em iPhone real ainda precisam de conferência com a versão corrigida.
- Revisão complementar de viewport: escala inicial 1.0 e zoom manual disponível, ajuste de texto em 100%, controles de formulário mobile em 16 px e alturas dinâmicas com fallback em vh. Playwright verificou a escala emulada depois de focar a busca, a fonte dos campos e o redimensionamento do drawer e do login. Lint, typecheck e build demo passaram. A suíte final registrou 122 aprovações e seis omissões previstas. A conferência de pinça e teclado nativos requer o dispositivo.
