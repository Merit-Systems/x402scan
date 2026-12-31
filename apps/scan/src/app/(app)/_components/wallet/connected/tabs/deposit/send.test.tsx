import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { zeroAddress } from 'viem';

import { WalletChainContext } from '@/app/(app)/_contexts/wallet-chain/context';
import { Chain } from '@/types/chain';
import type { SupportedChain } from '@/types/chain';

import { Send } from './send';

vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/components/ui/copy-code', () => ({
  CopyCode: ({ code }: { code: string }) => code,
}));

const wallet = '0x1111111111111111111111111111111111111111';

function render(chain: SupportedChain, address: string) {
  return renderToStaticMarkup(
    <WalletChainContext.Provider
      value={{ chain, setChain: vi.fn(), isFixed: false }}
    >
      <Send address={address} />
    </WalletChainContext.Provider>
  );
}

describe('USDC deposits', () => {
  it('keeps the Base address visible before the collapsed bridge option', () => {
    const html = render(Chain.BASE, wallet);
    expect(html).toContain(wallet);
    expect(html).toContain('<details');
    expect(html.indexOf(wallet)).toBeLessThan(html.indexOf('<details'));
    expect(html).not.toContain('open=""');
    expect(html).toContain('Bitpont and network fees');
    expect(html).toContain('Wait for your Base balance');
  });

  it('opens only the fixed market without a recipient or referrer', () => {
    const html = render(Chain.BASE, wallet);
    expect(html.match(/href="[^"]+"/g)).toEqual([
      'href="https://www.bitpont.com/bridge/arbitrum/usdc/base/usdc/#bridgeTicket"',
    ]);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toMatch(/referrerpolicy="no-referrer"/i);
  });

  it('keeps Solana deposits free of Base funding links', () => {
    const html = render(Chain.SOLANA, '11111111111111111111111111111111');
    expect(html).toContain('Send USDC on Solana');
    expect(html).not.toContain('Bitpont');
  });

  it.each(['', zeroAddress, 'invalid'])(
    'omits the bridge for an unusable address %s',
    address => {
      expect(render(Chain.BASE, address)).not.toContain('Bitpont');
    }
  );
});
