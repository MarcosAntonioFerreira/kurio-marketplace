import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { assets, Icon } from './home-composition';

const slides = [
  {
    name: 'Emerald Ape',
    desktop: 'emerald-ape-banner-hero.png',
    width: 450,
    height: 450,
    mobile: 'banners/mobile/emerald-ape-banner-hero-1.png',
    mobileWidth: 138,
    mobileHeight: 138,
  },
  {
    name: 'Neon Vessel',
    desktop: 'neon-vessel-banner-digital-selecionada.png',
    width: 578,
    height: 500,
    mobile: 'nfts/nft-neon-vessel-552.png',
    mobileWidth: 250,
    mobileHeight: 250,
  },
  {
    name: 'Sage Nomad',
    desktop: 'sage-nomad-banner-oferta-limitada.png',
    width: 620,
    height: 732,
    mobile: 'banners/mobile/sage-nomad-banner-3.png',
    mobileWidth: 620,
    mobileHeight: 732,
  },
] as const;

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function HomeHero({ paused = false }: { paused?: boolean }) {
  const [current, setCurrent] = useState(0);
  const [loadSecondary, setLoadSecondary] = useState(false);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia(reducedMotion).matches,
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoadSecondary(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia(reducedMotion);
    const onChange = () => setPlaying(!preference.matches);
    preference.addEventListener('change', onChange);
    return () => preference.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!playing || hovered || focused || paused) return;
    const timer = window.setTimeout(
      () => setCurrent((index) => (index + 1) % slides.length),
      6000,
    );
    return () => window.clearTimeout(timer);
  }, [current, playing, hovered, focused, paused]);

  return (
    <section
      className="home-hero"
      aria-labelledby="hero-title"
      aria-roledescription="carrossel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <button
        type="button"
        className="hero-keyboard-play sr-only"
        aria-label={playing ? 'Pausar carrossel' : 'Reproduzir carrossel'}
        onClick={() => setPlaying(!playing)}
      >
        <span>{playing ? 'Pausar carrossel' : 'Reproduzir carrossel'}</span>
      </button>
      <div className="hero-copy">
        <p className="hero-eyebrow">Bem-vindo à Kurio</p>
        <h1 id="hero-title">
          <span className="desktop-copy">
            Seja dono do futuro
            <br />
            da arte digital
          </span>
          <span className="mobile-copy">
            Seja dono da
            <br />
            cultura digital
          </span>
        </h1>
        <p className="hero-description">
          Descubra NFTs selecionados de criadores do mundo todo.
        </p>
        <Button asChild>
          <a href="#catalogo">
            Explorar
            <span className="mobile-copy" aria-hidden="true">
              {' '}
              <Icon name="arrow-right-button" width={13} height={11} />
            </span>
          </a>
        </Button>
      </div>
      <div className="hero-art">
        {slides.map(
          (slide, index) =>
            (loadSecondary || index === 0 || index === current) && (
              <picture
                className="hero-slide"
                data-active={index === current}
                key={slide.name}
                aria-hidden={index !== current}
              >
                <source
                  media="(min-width: 900px)"
                  srcSet={`${assets}/banners/desktop/${slide.desktop}`}
                  width={slide.width}
                  height={slide.height}
                />
                <img
                  src={`${assets}/${slide.mobile}`}
                  alt={slide.name}
                  width={slide.mobileWidth}
                  height={slide.mobileHeight}
                  fetchPriority={index === 0 ? 'high' : 'low'}
                />
              </picture>
            ),
        )}
        <div
          className="hero-decoration"
          data-active={current === 0}
          aria-hidden="true"
        />
      </div>

      <div
        className="hero-dots"
        role="group"
        aria-label="Controles do carrossel"
      >
        {slides.map(({ name }, index) => (
          <button
            type="button"
            className="hero-dot kurio-control"
            key={name}
            aria-label={`Mostrar ${name}`}
            aria-current={index === current ? 'true' : undefined}
            onClick={() => {
              setLoadSecondary(true);
              setCurrent(index);
            }}
          />
        ))}
      </div>
    </section>
  );
}
