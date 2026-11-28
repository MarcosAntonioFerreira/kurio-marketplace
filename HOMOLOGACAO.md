# Homologação do Kurio Marketplace

Abra a aplicação publicada ou execute o build demo com os comandos do [README](README.md). Os dados são demonstrativos e ficam no navegador, separados por origem.

## Dados de teste

| Recurso | Valor |
| --- | --- |
| Contas | ana@example.test e caio@example.test |
| Senha das contas | KurioDemo2026! |
| Nova conta | Colecionador Demo, avaliador@example.test, KurioDemo2026! |
| Ethereum | 0x1234567890123456789012345678901234567890 |
| Polygon | 0x0987654321098765432109876543210987654321 |
| Solana | 11111111111111111111111111111111 |
| Provedores de checkout | WalletConnect, MetaMask e Coinbase Wallet |
| Cupons | KURIO10 (10%), GENESIS20 (20%), EXPIRED10 (expirado) |

Cadastre carteiras em Meu perfil → Carteiras. Selecione a mesma rede dos itens no pagamento.

## Catálogo

| Categoria | NFTs por rede |
| --- | --- |
| Arte digital | Ethereum: Emerald Ape #042, Sage Nomad #009, Neon Vessel #552, Cosmic Bloom #118, Violet Nomad #314, Ivory Baron #088, Golden Beat #207, Golden Frequency #071 e Golden Signal #160. Polygon: Crimson Duke #401. Solana: Arctic Sage #402. |
| Fotografia | Ethereum: Cosmic Pioneer #403. Polygon: Abyss Explorer #404. |
| Música | Ethereum: Kong Z #406. Solana: Kong Iron Fist #405. |
| Arte 3D | Polygon: Midnight Count #407 e Kongfan #408. Solana: Santa Kong #409. |
| Colecionáveis | Ethereum: Grand Marshal #410. Solana: Father Kong #411. |
| Generativa | Ethereum: Warrior Thunder #412. |
| Jogos | Polygon: Freykong #413. |
| Assinaturas | Solana: Ape Kong #414. |
| Utilidade | Ethereum: What Hero #415. |

Emerald Ape, Crimson Duke, Arctic Sage, Abyss Explorer, Kong Z, Grand Marshal, Warrior Thunder e Freykong têm múltiplas edições. Midnight Count tem uma unidade. Freykong está totalmente esgotado. Arte 3D + Polygon retorna dois itens. Com teto de 1 ETH, retorna um. Arte 3D + Ethereum retorna zero. Busque Kong e ordene do menor para o maior preço para comparar valores.

## Compra completa

1. Acesse a Home.
2. Busque Emerald Ape.
3. Aplique Arte digital e Ethereum.
4. Use **Limpar filtros** e confira se a busca e a ordenação permaneceram.
5. Abra o detalhe de Emerald Ape #042.
6. Selecione a edição 1/50 e uma quantidade disponível.
7. Adicione ao carrinho como visitante.
8. Prossiga ao pagamento para criar a conta ou entrar.
9. Volte ao carrinho e confira a migração do item.
10. Adicione outro NFT Ethereum, como Sage Nomad #009.
11. Altere as quantidades no carrinho.
12. Aplique KURIO10.
13. Confira subtotal, desconto, taxa e total em ETH.
14. Abra o pagamento e selecione ou cadastre uma carteira Ethereum.
15. Confira o provedor cadastrado na carteira selecionada.
16. Confira a cotação e use **Confirmar compra**. Se a cotação mudar, revise os novos valores e confirme novamente.
17. Observe o pedido em processamento.
18. Aguarde a confirmação da API.
19. Confira transação, itens, taxa e total no recibo.
20. Recarregue a página do pedido e confira os mesmos valores.
21. Volte ao carrinho e confira a remoção das quantidades compradas.

## Cenários alternativos

Use Freykong para esgotamento e Midnight Count para limite de estoque. Digite um código desconhecido e EXPIRED10 para verificar mensagens distintas. Troque de conta após sair e confira se os dados privados permaneceram separados.

Para provocar condições específicas, abra o Console do navegador na aplicação. Execute esta função e, depois, os comandos da tabela.

```js
async function cenario(recurso, type, campos = {}) {
  const resposta = await fetch('/api/mock/' + recurso, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, ...campos }),
  });
  console.log(resposta.status);
}
```

| Condição | Comando e verificação |
| --- | --- |
| Preço alterado ou estoque zerado | `await cenario('catalog', 'update', { id: '042', price: '1.75', quantity: 4 })`. Substitua 4 por 0 para esgotar. Confira a cotação e revise novamente. |
| Recusa | `await cenario('checkout', 'decline')`. Confirme e confira os itens preservados. |
| Falha de conexão | `await cenario('checkout', 'offline')`. Para retomar, restaure `success` no mesmo recurso. |
| Resposta perdida | `await cenario('checkout', 'timeout')`. Confirme e use Retomar pedido. |
| Reconexão | `await cenario('checkout', 'slow')`. Confirme e, na tela pendente, execute `await cenario('catalog', 'disconnect')`. Confira a confirmação no mesmo endereço. |
| Sessão expirada | `await cenario('account', 'expire')` e recarregue uma rota privada. |
| Reset | Execute `await cenario('checkout', 'reset'); await cenario('catalog', 'reset'); await cenario('account', 'reset'); location.reload()`. O reset remove carrinhos, pedidos e dados de contas demonstrativas do navegador. |

### Saldo simulado e coleção pessoal

As carteiras começam com 100 ETH, 500.000 POL ou 10.000 SOL. No pagamento, a carteira principal compatível e seu provedor são selecionados automaticamente. Teste cada rede em uma compra separada. Consulte o recibo pelo menu **Transações** e as edições adquiridas em **Meus NFTs**. O saldo é debitado somente quando a API confirma o pedido.
