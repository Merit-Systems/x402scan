import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type {
  Facilitator,
  FacilitatorConfig,
  FacilitatorConfigConstructor,
  Token,
} from '../types';

interface BoternityConfig {
  apiKey: string;
}

const FACILITATOR_URL = 'https://boternity.com/facilitator';

const EURC_BASE_TOKEN: Token = {
  address: '0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42',
  decimals: 6,
  symbol: 'EURC',
};

export const boternity: FacilitatorConfigConstructor<BoternityConfig> = ({
  apiKey,
}) => ({
  url: FACILITATOR_URL,
  createAuthHeaders: async () => {
    const headers = { Authorization: `Bearer ${apiKey}` };
    return Promise.resolve({
      verify: headers,
      settle: headers,
      supported: headers,
      list: headers,
    });
  },
});

export const boternityDiscovery: FacilitatorConfig = {
  url: FACILITATOR_URL,
};

export const boternityFacilitator = {
  id: 'boternity',
  metadata: {
    name: 'BOTERNITY',
    image: 'https://boternity.com/icon.png',
    docsUrl: 'https://boternity.com/facilitator',
    color: '#2F6FED',
  },
  config: boternity,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x2e460bb08295fd796a99c97cf11cefd12c9dc171',
        tokens: [USDC_BASE_TOKEN, EURC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-12-17'),
      },
    ],
  },
} as const satisfies Facilitator<BoternityConfig>;
