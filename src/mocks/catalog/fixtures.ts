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

type EditionFixture = [
  label: string,
  price: string,
  stock: number,
  limit: number,
];
type CharacterFixture = [
  id: string,
  name: string,
  slug: string,
  category: Nft['category'],
  network: Nft['network'],
  rare: boolean,
  day: number,
  rank: number | null,
  editions: EditionFixture[],
  description: string,
  attributes: string[],
];

const characters: CharacterFixture[] = [
  [
    '401',
    'Crimson Duke',
    'crimson-duke',
    'arte-digital',
    'polygon',
    true,
    21,
    2,
    [
      ['1/50', '0.84', 6, 3],
      ['1/10', '1.44', 2, 2],
    ],
    'Retrato de um duque que trocou o salão da corte por uma coleção de arte em tons carmesim.',
    ['Carmesim', 'Nobreza', 'Retrato'],
  ],
  [
    '402',
    'Arctic Sage',
    'arctic-sage',
    'arte-digital',
    'solana',
    false,
    20,
    null,
    [
      ['1/10', '1.48', 3, 2],
      ['1/1', '2.98', 0, 1],
    ],
    'Um sábio do Ártico registra rotas entre geleiras antes que o vento apague suas marcas.',
    ['Geleiras', 'Cartografia', 'Explorador'],
  ],
  [
    '403',
    'Cosmic Pioneer',
    'cosmic-pioneer',
    'fotografia',
    'ethereum',
    false,
    19,
    null,
    [['Aberta', '0.42', 24, 5]],
    'Retrato de um pioneiro durante o reconhecimento de uma região desconhecida do espaço.',
    ['Espaço', 'Expedição', 'Retrato'],
  ],
  [
    '404',
    'Abyss Explorer',
    'abyss-explorer',
    'fotografia',
    'polygon',
    true,
    18,
    5,
    [
      ['1/50', '1.24', 4, 2],
      ['1/10', '1.94', 1, 1],
    ],
    'Registro de um explorador enviado para documentar a vida nas profundezas do oceano.',
    ['Abismo', 'Oceano', 'Expedição'],
  ],
  [
    '405',
    'Kong Iron Fist',
    'kong-iron-fist',
    'musica',
    'solana',
    false,
    17,
    8,
    [['1/50', '0.66', 12, 4]],
    'Kong Iron Fist transforma batidas metálicas em uma composição de percussão industrial.',
    ['Percussão', 'Metal', 'Ritmo industrial'],
  ],
  [
    '406',
    'Kong Z',
    'kong-z',
    'musica',
    'ethereum',
    true,
    16,
    null,
    [
      ['1/10', '1.86', 2, 2],
      ['1/1', '3.06', 1, 1],
    ],
    'Kong Z monta suas faixas com sintetizadores, ruído urbano e gravações de campo.',
    ['Sintetizador', 'Ruído urbano', 'Gravações de campo'],
  ],
  [
    '407',
    'Midnight Count',
    'midnight-count',
    'arte-3d',
    'polygon',
    true,
    15,
    3,
    [['1/1', '2.36', 1, 1]],
    'Escultura digital de um conde que só recebe visitantes depois da meia-noite.',
    ['Meia-noite', 'Nobreza', 'Escultura'],
  ],
  [
    '408',
    'Kongfan',
    'kongfan',
    'arte-3d',
    'polygon',
    false,
    14,
    null,
    [['Aberta', '0.76', 18, 5]],
    'Personagem tridimensional inspirado em um fã que reúne lembranças das aventuras dos Kongs.',
    ['Fã-clube', 'Memorabilia', 'Personagem 3D'],
  ],
  [
    '409',
    'Santa Kong',
    'santa-kong',
    'arte-3d',
    'solana',
    false,
    13,
    null,
    [['1/50', '1.12', 7, 3]],
    'Personagem tridimensional de um Kong que cruza a neve para entregar presentes.',
    ['Inverno', 'Presentes', 'Personagem 3D'],
  ],
  [
    '410',
    'Grand Marshal',
    'grand-marshal',
    'colecionaveis',
    'ethereum',
    true,
    12,
    6,
    [
      ['1/10', '2.68', 2, 2],
      ['1/1', '3.88', 0, 1],
    ],
    'Colecionável de um marechal que conserva os estandartes de antigas campanhas.',
    ['Comando', 'Estandartes', 'Veterano'],
  ],
  [
    '411',
    'Father Kong',
    'father-kong',
    'colecionaveis',
    'solana',
    false,
    11,
    null,
    [['1/50', '0.94', 9, 3]],
    'Father Kong guarda as histórias dos primeiros viajantes e as transmite à nova geração.',
    ['Ancestralidade', 'Narrador', 'Clã Kong'],
  ],
  [
    '412',
    'Warrior Thunder',
    'warrior-thunder',
    'generativa',
    'ethereum',
    false,
    10,
    9,
    [
      ['1/50', '0.55', 11, 3],
      ['Aberta', '0.35', 30, 6],
    ],
    'Retrato generativo de um guerreiro, construído com variações de raios e padrões de tempestade.',
    ['Raios', 'Tempestade', 'Arte generativa'],
  ],
  [
    '413',
    'Freykong',
    'freykong',
    'jogos',
    'polygon',
    true,
    9,
    null,
    [
      ['1/10', '1.56', 0, 2],
      ['1/50', '0.96', 0, 3],
    ],
    'Personagem de jogo inspirado em um guardião que protege as trilhas de uma floresta antiga.',
    ['Guardião', 'Floresta', 'Personagem de jogo'],
  ],
  [
    '414',
    'Ape Kong',
    'ape-kong',
    'assinaturas',
    'solana',
    false,
    8,
    null,
    [['Aberta', '0.31', 20, 5]],
    'Retrato de Ape Kong para a série de assinaturas da comunidade Kurio.',
    ['Comunidade', 'Série de assinaturas', 'Clã Kong'],
  ],
  [
    '415',
    'What Hero',
    'what-hero',
    'utilidade',
    'ethereum',
    false,
    7,
    null,
    [['Aberta', '0.27', 40, 8]],
    'Personagem da série de utilidade da Kurio, inspirado em um herói que resolve imprevistos com engenhosidade.',
    ['Herói', 'Engenhosidade', 'Série de utilidade'],
  ],
];

const characterSeed = () =>
  characters.map(
    ([
      id,
      name,
      slug,
      category,
      network,
      rare,
      day,
      trendingRank,
      editions,
      description,
      attributes,
    ]) =>
      nftDetail.parse({
        id,
        name: `${name} #${id}`,
        description,
        category,
        network,
        rare,
        trendingRank,
        attributes,
        collection: 'kurio-studio',
        image: {
          url: `/assets/nfts/nft-${slug}-${id}.png`,
          width: 1254,
          height: 1254,
          alt: name,
        },
        displayPriceEth: editions[0][1],
        defaultEditionId: `${id}-1`,
        editions: editions.map(
          ([label, unitPriceEth, availableQuantity, purchaseLimit], index) => ({
            id: `${id}-${index + 1}`,
            label,
            unitPriceEth,
            availableQuantity,
            purchaseLimit,
          }),
        ),
        available: editions.some(([, , stock]) => stock > 0),
        gallery: [],
        creator: null,
        listedAt: new Date(Date.UTC(2026, 6, day)).toISOString(),
        version: 1,
      }),
  );

export function catalogSeed(partialPage: boolean): Nft[] {
  const rows = [
    ...originals.map(([id, name, slug, price]) => ({
      id,
      name,
      image: `/assets/nfts/nft-${slug}-${id}.png`,
      price,
    })),
    ...(partialPage ? fictional : []).map((name, index) => {
      const [sourceId, , slug] = originals[index % originals.length];
      return {
        id: String(901 + index),
        name,
        image: `/assets/nfts/nft-${slug}-${sourceId}.png`,
        price: ['0.39', '0.59', '1.19', '2.49'][index % 4],
      };
    }),
  ];
  const existing = rows.map((row, index) => {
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
  return partialPage ? existing : [...existing, ...characterSeed()];
}
