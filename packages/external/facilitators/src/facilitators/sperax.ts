import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type { Facilitator, FacilitatorConfig } from '../types';

export const sperax: FacilitatorConfig = {
  url: 'https://x402.sperax.io',
};

export const speraxDiscovery: FacilitatorConfig = {
  url: 'https://x402.sperax.io',
};

export const speraxFacilitator = {
  id: 'sperax',
  metadata: {
    name: 'Sperax',
    image: 'https://x402scan.com/sperax.png',
    docsUrl: 'https://github.com/Sperax/USDs-x402-facilitator',
    color: '#7C83FD',
  },
  config: sperax,
  discoveryConfig: speraxDiscovery,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x402bb1a2b614e4fba1a19b270fb8183fa7e18402',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-11-21'),
      },
      {
        address: '0x4028c2799f576c3e0477b10836154dd615463402',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-11-21'),
      },
    ],
  },
} as const satisfies Facilitator;
