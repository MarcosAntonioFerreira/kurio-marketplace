import { nftDetail, type Nft } from '@/contracts/catalog';

const originals = [
  ['042', 'Emerald Ape', 'emerald-ape', '1.19'],
  ['009', 'Sage Nomad', 'sage-nomad', '1.69'],
  ['552', 'Neon Vessel', 'neon-vessel', '1.99'],
  ['118', 'Cosmic Bloom', 'cosmic-bloom', '1.29'],
  ['314', 'Violet Nomad', 'violet-nomad', '1.39'],
  ['088', 'Ivory Baron', 'ivory-baron', '1.79'],
  ['207', 'Golden Beat', 'golden-beat', '0.99'],
  ['071', 'Golden Frequency', 'golden-frequency', '0.59'],
  ['160', 'Golden Signal', 'golden-signal', '0.39'],
] as const;

const fictional = [
  'Astral Echo',
  'Copper Dawn',
  'Velvet Orbit',
  'Solar Drift',
  'Jade Horizon',
  'Prism Harbor',
  'Cinder Current',
  'Amber Pulse',
  'Lunar Loom',
  'Opal Circuit',
];

export function catalogSeed(partialPage: boolean): Nft[] {
  const rows = [
    ...originals.map(([id, name, slug, price]) => ({
      id,
      name,
      image: `/assets/nfts/nft-${slug}-${id}.png`,
      price,
    })),
    ...fictional.slice(0, partialPage ? 10 : 9).map((name, index) => {
      const [sourceId, , slug] = originals[index % originals.length];
      return {
        id: String(901 + index),
        name,
        image: `/assets/nfts/nft-${slug}-${sourceId}.png`,
        price: ['0.39', '0.59', '1.19', '2.49'][index % 4],
      };
    }),
  ];
  return rows.map((row, index) => {
    const emerald = row.id === '042';
    const special = index >= 15;
    const editions = (
      emerald ? ['1/1', '1/10', '1/50', 'Aberta'] : ['1/50']
    ).map((label, editionIndex) => ({
      id: `${row.id}-${editionIndex + 1}`,
      label,
      unitPriceEth: emerald
        ? ['2.39', '1.59', row.price, '0.95'][editionIndex]
        : row.price,
      availableQuantity:
        index === 16 || (emerald && editionIndex === 0) ? 0 : 8,
      purchaseLimit: emerald ? [1, 2, 3, 3][editionIndex] : 3,
    }));
    return nftDetail.parse({
      id: row.id,
      name: `${row.name} #${row.id}`,
      description: emerald
        ? 'Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.'
        : 'Colecionável digital da seleção Kurio.',
      image: {
        url: row.image,
        width: index % 9 === 3 ? 224 : 250,
        height: index % 9 === 3 ? 286 : 250,
        alt: row.name,
      },
      gallery: [],
      rating: emerald ? { score: 4.8, count: 19 } : undefined,
      category: special
        ? index % 2
          ? 'musica'
          : 'generativa'
        : 'arte-digital',
      collection: special ? 'kurio-studio' : 'kurio-apes',
      network: special ? (index % 2 ? 'polygon' : 'solana') : 'ethereum',
      displayPriceEth: row.price,
      previousPriceEth: row.id === '552' ? '2.29' : undefined,
      available: editions.some(
        ({ availableQuantity }) => availableQuantity > 0,
      ),
      rare: row.id === '552',
      defaultEditionId: editions[emerald ? 2 : 0].id,
      editions,
      attributes: emerald ? ['Óculos', 'Esmeralda', 'Raro'] : [],
      creator: null,
      listedAt: new Date(Date.UTC(2026, 6, 29 - index)).toISOString(),
      trendingRank: index % 3 === 0 ? index + 1 : null,
      version: 1,
    });
  });
}
