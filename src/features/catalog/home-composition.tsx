import { Link, useRouterState } from '@tanstack/react-router';
import { normalizeCatalogSearch } from '@/contracts/catalog';
import { NewsletterForm } from './newsletter-form';
import type { ReactNode } from 'react';
import { AccountControl } from '@/features/account/account-control';
import { useSession } from '@/features/account/session';
import { useCartQuery } from '@/features/checkout/basket';
import { Button } from '@/components/ui/button';

export const assets = '/assets';

export function Icon({
  name,
  width = 20,
  height = width,
}: {
  name: string;
  width?: number;
  height?: number;
}) {
  return (
    <img
      alt=""
      src={`${assets}/icons/${name}-icon.svg`}
      width={width}
      height={height}
    />
  );
}

function CartLink({ mobile = false }: { mobile?: boolean }) {
  const { data: session } = useSession();
  const { data } = useCartQuery(session ?? null, session !== undefined);
  const count =
    session === undefined
      ? 0
      : (data?.lines.reduce((total, line) => total + line.quantity, 0) ?? 0);
  return (
    <Link
      to="/carrinho"
      className={
        mobile
          ? 'cart-icon-link dock-action kurio-icon-action'
          : 'cart-icon-link kurio-icon-action'
      }
      aria-label={
        count
          ? `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`
          : 'Carrinho'
      }
    >
      <Icon
        name={mobile ? 'mobile/cart-full' : 'desktop/cart'}
        width={mobile ? 18 : 24}
        height={mobile ? 17 : 24}
      />
      {count > 0 && (
        <span className="cart-count" aria-hidden="true">
          {count}
        </span>
      )}
    </Link>
  );
}

export function CatalogHeader({
  children,
  detail = false,
}: {
  children: ReactNode;
  detail?: boolean;
}) {
  const home = detail ? '/' : '';
  return (
    <header className="desktop-header">
      <div className="container-kurio header-inner">
        <a aria-label="Kurio, início" href={home + '#topo'}>
          <img
            src={`${assets}/brand/kurio-logo.svg`}
            alt="Kurio"
            width="47"
            height="11"
          />
        </a>
        <nav aria-label="Navegação principal">
          <a href={home + '#topo'} aria-current={detail ? undefined : 'page'}>
            Início
          </a>
          <a
            href={home + '#catalogo'}
            aria-current={detail ? 'page' : undefined}
          >
            Mercado
          </a>
          <Link className="info-nav-link" to="/criadores">
            Criadores
          </Link>
          <Link className="info-nav-link" to="/aprenda">
            Aprenda
          </Link>
        </nav>
        <div className="header-actions">
          {children}
          <CartLink />
          <AccountControl />
        </div>
      </div>
    </header>
  );
}

export function MobileDock() {
  const path = useRouterState({
    select: ({ location }) => location.pathname.replace(/\/$/, '') || '/',
  });
  return (
    <nav className="mobile-dock" aria-label="Navegação móvel">
      <Link
        className="dock-action"
        to="/"
        search={normalizeCatalogSearch({})}
        hash="topo"
        activeOptions={{ exact: true, includeSearch: false }}
        aria-label="Início"
        aria-current={path === '/' ? 'page' : undefined}
      >
        <Icon name="mobile/home" width={16} height={17} />
      </Link>
      <Link
        className="dock-action kurio-icon-action"
        to="/favoritos"
        aria-label="NFTs favoritos"
      >
        <Icon name="mobile/heart-favorite-full" width={20} height={18} />
      </Link>
      <span className="dock-scan" aria-hidden="true">
        <Icon name="mobile/scan" width={27} height={24} />
      </span>
      <CartLink mobile />
      <div
        className="dock-account"
        data-current={
          ['/perfil', '/carteiras', '/meus-nfts', '/transacoes'].includes(path)
            ? 'true'
            : undefined
        }
      >
        <AccountControl compact />
      </div>
    </nav>
  );
}

const promotions = [
  [
    'emerald-ape-banner-genesis-limitado.png',
    'Lançamentos gênesis de edição limitada',
    'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
    574,
  ],
  [
    'neon-vessel-banner-digital-selecionada.png',
    'Arte digital selecionada e muito mais',
    'Explore novos artistas, coleções verificadas e obras digitais que definem a',
    578,
  ],
] as const;
const stories = [
  [
    'neon-vessel-552',
    '12',
    '6',
    'Como funciona a propriedade de NFTs',
    'Aprenda a colecionar, negociar e verificar ativos digitais.',
  ],
  [
    'emerald-ape-042',
    '13',
    '2',
    '10 artistas digitais para acompanhar',
    'Conheça criadores que moldam a cultura digital.',
  ],
  [
    'sage-nomad-009',
    '15',
    '3',
    'Raridade, atributos e procedência',
    'Entenda raridade, procedência, direitos autorais e utilidade.',
  ],
  [
    'golden-beat-207',
    '15',
    '2',
    'Como proteger sua carteira',
    'Proteja sua carteira, seus ativos e sua identidade.',
  ],
] as const;

export function HomeEditorial() {
  return (
    <div className="home-editorial container-kurio">
      <section className="promotion-grid" aria-label="Destaques da Kurio">
        {promotions.map(([image, title, description, width]) => (
          <article key={image}>
            <img
              src={`${assets}/banners/desktop/${image}`}
              width={width}
              height="500"
              loading="lazy"
              alt=""
            />
            <div>
              <h2>{title}</h2>
              <p>{description}</p>
              <Button asChild>
                <a href="#catalogo" className="promotion-cta">
                  Explorar{' '}
                  <Icon name="arrow-right-button" width={13} height={11} />
                </a>
              </Button>
            </div>
          </article>
        ))}
      </section>
      <section className="editorial">
        <h2>Diário da Cunhagem</h2>
        <p>
          Histórias, guias e insights para colecionadores sobre o universo da
          propriedade digital.
        </p>
        <div className="editorial-grid">
          {stories.map(([image, day, minutes, title, description]) => (
            <article key={image}>
              <img
                src={`${assets}/nfts/nft-${image}.png`}
                width="250"
                height="250"
                alt=""
                loading="lazy"
              />
              <div className="editorial-card-copy">
                <p>
                  {day} de setembro &nbsp; | &nbsp; Leitura de {minutes} min
                </p>
                <h3>{title}</h3>
                <p>{description}</p>
                <span>Ler mais →</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

const footerGroups = [
  [
    'Meu perfil',
    'Meu perfil',
    'Minha coleção',
    'Atividade',
    'Estúdio do criador',
    'Lista de interesse',
  ],
  [
    'Central de ajuda',
    'Central de ajuda',
    'Como comprar NFTs',
    'Carteira e segurança',
    'Política do mercado',
    'Denunciar item',
  ],
  ['Coleções', 'Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Utilidade'],
];
const socialIcons = [
  ['facebook', 8, 16],
  ['instagram', 16, 16],
  ['twitter', 16, 13],
  ['linkedin', 15, 15],
  ['union', 19, 14],
] as const;
const footerFeatures = [
  [
    'W',
    'Segurança da carteira',
    'Proteja sua carteira e colecione arte digital verificada com confiança.',
  ],
  [
    'C',
    'Criadores em destaque',
    'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  ],
  [
    'D',
    'Alertas de lançamentos',
    'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  ],
] as const;

export function HomeFooter() {
  return (
    <footer className="home-footer container-kurio">
      <div className="footer-top">
        {footerFeatures.map(([letter, title, copy]) => (
          <section className="footer-feature" key={letter}>
            <span aria-hidden="true">{letter}</span>
            <h2>{title}</h2>
            <p>{copy}</p>
          </section>
        ))}
        <section className="footer-newsletter">
          <h2>Antecipe-se ao próximo lançamento</h2>
          <NewsletterForm />
          <p>
            Receba lançamentos selecionados, histórias de criadores e novidades
            do mercado.
          </p>
        </section>
      </div>
      <div className="footer-band">
        <img
          src={`${assets}/brand/kurio-logo.svg`}
          alt="Kurio"
          width="47"
          height="11"
        />
        <p>
          Feito para colecionadores,
          <br /> criadores e cultura
        </p>
        <p>contato@email.com</p>
        <p>+55 11 4002 8922</p>
      </div>
      <div className="footer-links">
        {footerGroups.map(([heading, ...items]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <ul>
              {items.map((item) => (
                <li key={item}>
                  {item === 'Estúdio do criador' ? (
                    <Link to="/criadores">{item}</Link>
                  ) : item === 'Como comprar NFTs' ? (
                    <Link to="/aprenda">{item}</Link>
                  ) : (
                    item
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2>Redes sociais</h2>
          <div className="social-icons" aria-hidden="true">
            {socialIcons.map(([name, width, height]) => (
              <span key={name}>
                <img
                  alt=""
                  src={`${assets}/icons/${name}-icon.svg`}
                  width={width}
                  height={height}
                />
              </span>
            ))}
          </div>
          <h2>Carteiras compatíveis</h2>
          <ul className="footer-wallets">
            <li>MetaMask</li>
            <li>WalletConnect</li>
            <li>Coinbase</li>
          </ul>
        </section>
      </div>
      <small>© 2026 Kurio. Propriedade digital para todos.</small>
    </footer>
  );
}
