import Decimal from 'decimal.js';
import type { Nft } from '@/contracts/catalog';

import { simulatedCurrencies } from '@/contracts/simulated-currencies';

export function NativePrice({
  amount,
  network,
}: {
  amount: string;
  network: Nft['network'];
}) {
  if (network === 'ethereum') return null;
  const { currency, rate } = simulatedCurrencies[network];
  return (
    <small className="native-price">
      ≈ {new Decimal(amount).times(rate).toDecimalPlaces(4).toFixed()}{' '}
      {currency} (simulado)
    </small>
  );
}
