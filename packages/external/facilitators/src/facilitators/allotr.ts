import { Network } from '../types';
import { USDC_BASE_TOKEN } from '../constants';

import type {
  Facilitator,
  FacilitatorConfig,
  FacilitatorConfigConstructor,
} from '../types';

interface AllotrProps {
  apiKey: string;
}

export const allotr: FacilitatorConfigConstructor<AllotrProps> = ({
  apiKey,
}) => ({
  url: 'https://facilitator.allotr.xyz',
  createAuthHeaders: () => {
    return Promise.resolve({
      verify: {
        Authorization: `Bearer ${apiKey}`,
      },
      settle: {
        Authorization: `Bearer ${apiKey}`,
      },
      supported: {},
    });
  },
});

export const allotrDiscovery: FacilitatorConfig = {
  url: 'https://facilitator.allotr.xyz',
};

export const allotrFacilitator = {
  id: 'allotr',
  metadata: {
    name: 'Allotr',
    image: 'https://x402scan.com/allotr.png',
    docsUrl: 'https://allotr.xyz/docs/facilitator-api',
    color: '#A9C6FF',
  },
  config: allotr,
  discoveryConfig: allotrDiscovery,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x2cfa7fd8c516586f138bc769fc43ad444d801970',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-12-11'),
      },
      {
        address: '0x27528d9db73ff870e5364322c5d38cf073bd8347',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-12-28'),
      },
      {
        address: '0xc35b1e0e65508ce0fb166fe77c4f4a41e44fd48b',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-12-31'),
      },
      {
        address: '0x9862c5fe037e99659067b586e534ae790756adae',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-12-31'),
      },
      {
        address: '0x23d24a8d7be60b6b4773eec32b6efc458775552d',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2027-01-01'),
      },
      {
        address: '0x0793576c58c93410d09ed7bc3d15d7891443ac5e',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2027-01-01'),
      },
    ],
  },
} as const satisfies Facilitator<AllotrProps>;
