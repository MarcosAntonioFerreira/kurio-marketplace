# Diretrizes do NFT Marketplace

- Leia integralmente o CHALLENGE.md antes de alterar o projeto. Ele é a fonte oficial. Preserve seu conteúdo e registre dúvidas ou lacunas no PROGRESS.md.
- Respeite o escopo aprovado. Entregue os fluxos oficiais de descoberta, compra e conta conforme o Figma e o CHALLENGE.md. Use simulações para APIs, autenticação, carteiras e pagamentos.
- Preserve todas as tecnologias listadas no desafio. Confira engines e peerDependencies das versões candidatas antes de instalar. Versione o package-lock.json e confirme a instalação limpa com npm ci.
- Organize o código por domínio de negócio, com rotas finas e infraestrutura compartilhada apenas quando necessária. Use TypeScript estrito e evite camadas genéricas e dependências sem uso.
- Mantenha fixtures nos handlers MSW. Faça consultas com Axios e TanStack Query. Use socket.io-client e receba eventos pelo protocolo Socket.IO via MSW. Setters e callbacks chamados diretamente não comprovam a integração.
- Tipifique e valide contratos. Preserve valores ETH como strings decimais, isole dados privados por sessão e comprove idempotência e recuperação da compra. Registre a justificativa de bibliotecas complementares.
- Entregue URL pública e link do repositório. Verifique acesso direto, recarga, mocks e tempo real no build publicado. Documente a ativação e o reset dos cenários.
- Execute as verificações disponíveis, corrija falhas e registre comando, resultado e evidência no PROGRESS.md. Registre decisões e justificativas no ARCHITECTURE.md. Identifique explicitamente verificações pendentes ou bloqueadas.

## Aprovações e governança

- Obtenha aprovação explícita do usuário antes de iniciar cada etapa do PLAN.md. Ao encerrá-la, atualize o PROGRESS.md, apresente o relatório e aguarde nova aprovação. O avanço automático é proibido.
- Preserve decisões arquiteturais previamente aprovadas. Qualquer mudança depende de autorização.
- Preserve todas as tecnologias obrigatórias.
- Antes de modificar uma funcionalidade já validada, apresente a justificativa e o impacto da mudança.
- Fundamente requisitos, contratos e comportamentos no CHALLENGE.md. Defina os contratos previstos no enunciado e registre as decisões correspondentes.
- Se houver dúvida relevante ou divergência sobre o enunciado, apresente o problema e aguarde a decisão do usuário.
- Execute comandos destrutivos somente com autorização.
- Declare uma funcionalidade concluída apenas com evidências de validação.

## Relatório obrigatório ao final de cada etapa

- Objetivo da etapa.
- Implementações realizadas.
- Arquivos criados e modificados.
- Testes e verificações executados.
- Resultados obtidos.
- Problemas e limitações.
- Decisões que necessitam de aprovação.
- Próxima etapa proposta.
