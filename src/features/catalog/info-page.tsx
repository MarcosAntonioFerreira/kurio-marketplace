import { Link } from '@tanstack/react-router';
import { normalizeCatalogSearch } from '@/contracts/catalog';
import { CatalogHeader, MobileDock } from '@/features/catalog/home-composition';

const creators = [
  {
    name: 'Lia Vale',
    image: 'emerald-ape-042',
    description:
      'Retratos com cores intensas e detalhes inspirados na natureza.',
  },
  {
    name: 'Noah Lume',
    image: 'sage-nomad-009',
    description:
      'Personagens que combinam roupas de viagem e referências urbanas.',
  },
];
export function InfoPage({ mode }: { mode: 'creators' | 'learn' }) {
  return (
    <>
      <CatalogHeader detail>{null}</CatalogHeader>
      <main className="container-kurio purchase-page info-page">
        {mode === 'creators' ? (
          <>
            <h1>Criadores da Kurio Apes</h1>
            <p>
              Kurio Apes reúne retratos digitais de personagens com estilos
              próprios. Conheça dois artistas fictícios da coleção.
            </p>
            <ul className="owned-grid">
              {creators.map((artist) => (
                <li className="purchase-card" key={artist.name}>
                  <img
                    src={'/assets/nfts/nft-' + artist.image + '.png'}
                    alt=""
                    width={250}
                    height={250}
                  />
                  <h2>{artist.name}</h2>
                  <p>{artist.description}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h1>Aprenda a colecionar no Kurio</h1>
            <h2>O que são NFTs?</h2>
            <p>
              Tokens não fungíveis identificam itens digitais e suas edições.
            </p>
            <h2>Carteiras e redes</h2>
            <p>
              Uma carteira identifica seu endereço em uma rede. Cadastre um
              endereço compatível com Ethereum (ETH), Polygon (POL) ou Solana
              (SOL).
            </p>
            <h2>Como comprar e consultar seus NFTs</h2>
            <p>
              Escolha uma edição, adicione ao carrinho e confirme com uma
              carteira da mesma rede. O recibo fica em Transações e os itens
              confirmados aparecem em Meus NFTs.
            </p>
            <p>
              O Kurio é demonstrativo. Conexões, saldos e compras são simulados.
            </p>
          </>
        )}
        <Link
          className="purchase-cta"
          to="/"
          search={normalizeCatalogSearch({})}
          hash="catalogo"
        >
          Explorar marketplace
        </Link>
      </main>
      <MobileDock />
    </>
  );
}
