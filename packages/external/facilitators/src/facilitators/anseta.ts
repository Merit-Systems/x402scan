import { Network } from '../types';
import { USDC_BASE_TOKEN, USDC_SOLANA_TOKEN } from '../constants';

import type { Facilitator, FacilitatorConfigConstructor } from '../types';

interface AnsetaProps {
  apiKey: string;
}

export const anseta: FacilitatorConfigConstructor<AnsetaProps> = ({
  apiKey,
}) => ({
  url: 'https://x402-facilitator.anseta.com',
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

export const ansetaFacilitator = {
  id: 'anseta',
  metadata: {
    name: 'Anseta',
    image: 'https://x402scan.com/anseta.png',
    docsUrl: 'https://anseta.com',
    color: '#0B4361',
  },
  config: anseta,
  addresses: {
    [Network.BASE]: [
      {
        address: '0x6014a8a208dc53600af9dc8b0b49c4bfde399df6',
        tokens: [USDC_BASE_TOKEN],
        dateOfFirstTransaction: new Date('2026-10-05'),
      },
    ],
    [Network.SOLANA]: [
      {
        address: 'DPgcBtwu7uzGLvzK7De3TXcZ4TA1H6cXEmkA37gHP6nL',
        tokens: [USDC_SOLANA_TOKEN],
        dateOfFirstTransaction: new Date('2026-10-05'),
      },
    ],
  },
} as const satisfies Facilitator<AnsetaProps>;
