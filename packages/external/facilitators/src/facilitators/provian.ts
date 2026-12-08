import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type { Facilitator, FacilitatorConfig } from '../types';

export const provian: FacilitatorConfig = {
  url: 'https://facilitator.provian.ai',
};

export const provianFacilitator = {
  id: 'provian',
  metadata: {
    name: 'Provian',
    image: 'https://x402scan.com/provian.png',
    docsUrl: 'https://provian.ai/developers',
    color: '#2F7BFF',
  },
  config: provian,
  addresses: {
    [Network.BASE]: [
      {
        address: '0xa37fc594e98e951571c771c9e77cdc73f67d3efb',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-10-04'),
      },
    ],
  },
} as const satisfies Facilitator;
