import { useId, useState, type FormEvent } from 'react';
import Decimal from 'decimal.js';
import {
  categories,
  collections,
  eth,
  networks,
  type CatalogSearch,
} from '@/contracts/catalog';
import { Button } from '@/components/ui/button';

type Filters = Pick<
  CatalogSearch,
  'category' | 'collection' | 'network' | 'minPriceEth' | 'maxPriceEth' | 'sort'
>;
type Props = {
  search: CatalogSearch;
  facets?: {
    categories: Record<string, number>;
    networks: Record<string, number>;
  };
  change: (patch: Partial<Filters>) => void;
  mobile?: boolean;
};

export function CatalogFilters({ search, facets, change, mobile }: Props) {
  const priceErrorId = useId();
  const [error, setError] = useState('');
  const [priceReset, setPriceReset] = useState(0);
  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const min = String(form.get('min') ?? '')
      .trim()
      .replace(',', '.');
    const max = String(form.get('max') ?? '')
      .trim()
      .replace(',', '.');
    if (
      (min && !eth.safeParse(min).success) ||
      (max && !eth.safeParse(max).success) ||
      (min && max && new Decimal(min).gt(max))
    ) {
      setError('Informe uma faixa válida em ETH.');
      return;
    }
    setError('');
    change({ minPriceEth: min || undefined, maxPriceEth: max || undefined });
  }

  return (
    <div className="catalog-filters">
      <fieldset>
        <legend>Categorias</legend>
        {Object.entries(categories).map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={search.category === key}
            onClick={() =>
              change({
                category:
                  search.category === key
                    ? undefined
                    : (key as Filters['category']),
              })
            }
          >
            <span>{label}</span>
            <span aria-hidden="true">({facets?.categories[key] ?? 0})</span>
          </button>
        ))}
      </fieldset>
      <form
        aria-label="Faixa de preço"
        onSubmit={applyPrice}
        key={`${search.minPriceEth}:${search.maxPriceEth}:${priceReset}`}
      >
        <fieldset>
          <legend>Faixa de preço</legend>
          <div className="price-track" aria-hidden="true" />
          <div className="price-fields">
            <input
              aria-label="Preço mínimo em ETH"
              name="min"
              inputMode="decimal"
              placeholder="0,02"
              defaultValue={search.minPriceEth}
              aria-invalid={!!error}
              aria-describedby={error ? priceErrorId : undefined}
            />
            <span>–</span>
            <input
              aria-label="Preço máximo em ETH"
              name="max"
              inputMode="decimal"
              placeholder="12,30"
              defaultValue={search.maxPriceEth}
              aria-invalid={!!error}
              aria-describedby={error ? priceErrorId : undefined}
            />
            <span>ETH</span>
          </div>
          {error && (
            <p id={priceErrorId} role="alert">
              {error}
            </p>
          )}
          <Button type="submit">Aplicar</Button>
        </fieldset>
      </form>
      <fieldset>
        <legend>Rede</legend>
        {Object.entries(networks).map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={search.network === key}
            onClick={() =>
              change({
                network:
                  search.network === key
                    ? undefined
                    : (key as Filters['network']),
              })
            }
          >
            <span>{label}</span>
            <span aria-hidden="true">({facets?.networks[key] ?? 0})</span>
          </button>
        ))}
      </fieldset>
      <label className="filter-select">
        Coleção
        <select
          value={search.collection ?? ''}
          onChange={(event) =>
            change({
              collection: (event.target.value ||
                undefined) as Filters['collection'],
            })
          }
        >
          <option value="">Todas as coleções</option>
          {Object.entries(collections).map(([key, value]) => (
            <option key={key} value={key}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setError('');
          setPriceReset((reset) => reset + 1);
          change({
            category: undefined,
            network: undefined,
            collection: undefined,
            minPriceEth: undefined,
            maxPriceEth: undefined,
          });
        }}
      >
        Limpar filtros
      </Button>
      {mobile && (
        <CatalogSort value={search.sort} change={(sort) => change({ sort })} />
      )}
    </div>
  );
}

export function CatalogSort({
  value,
  change,
}: {
  value: CatalogSearch['sort'];
  change: (sort: CatalogSearch['sort']) => void;
}) {
  return (
    <label className="catalog-sort">
      Ordenar por:
      <select
        value={value}
        onChange={(event) =>
          change(event.target.value as CatalogSearch['sort'])
        }
      >
        <option value="newest">Listados recentemente</option>
        <option value="price-asc">Menor preço</option>
        <option value="price-desc">Maior preço</option>
      </select>
    </label>
  );
}
