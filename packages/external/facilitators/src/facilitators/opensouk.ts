import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type { Facilitator, FacilitatorConfig } from '../types';

// Verify and settle requests must be signed by a registered OpenSouk merchant,
// so no drop-in config is exported for it.
const opensouk: FacilitatorConfig = {
  url: 'https://facilitator.opensouk.ai',
};

export const opensoukFacilitator = {
  id: 'opensouk',
  metadata: {
    name: 'OpenSouk',
    image: 'https://x402scan.com/opensouk.png',
    docsUrl: 'https://docs.opensouk.ai',
    color: '#3043FF',
  },
  config: opensouk,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x636cd888ba07f9167cd4ad1d709c3be773c1c7ee',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-11-14'),
      },
    ],
  },
} as const satisfies Facilitator;
