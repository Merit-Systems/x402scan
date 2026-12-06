import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type { Facilitator, FacilitatorConfig } from '../types';

// Private: it settles x402 payments for the Sapiens Sintéticos API only
// (www.sapiensinteticos.com) and takes no outside requests, so no drop-in
// config is exported for it.
const sapiens: FacilitatorConfig = {
  url: 'https://www.sapiensinteticos.com',
};

export const sapiensFacilitator = {
  id: 'sapiens',
  metadata: {
    name: 'Sapiens Sintéticos',
    image: 'https://x402scan.com/sapiens.png',
    docsUrl: 'https://www.sapiensinteticos.com',
    color: '#8EF1A4',
  },
  config: sapiens,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x3132eab780ee715a9184b2fd5f2cdf4160c29096',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-11-23'),
      },
    ],
  },
} as const satisfies Facilitator;
