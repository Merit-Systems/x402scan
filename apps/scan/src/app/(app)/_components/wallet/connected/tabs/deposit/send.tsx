import React from 'react';

import Image from 'next/image';
import { isAddress, zeroAddress } from 'viem';

import { CopyCode } from '@/components/ui/copy-code';
import { useWalletChain } from '../../../../../_contexts/wallet-chain/hook';
import { Chain, CHAIN_ICONS, CHAIN_ID, CHAIN_LABELS } from '@/types/chain';
import { USDC_ADDRESS } from '@/lib/utils';

interface Props {
  address: string;
}

export const Send: React.FC<Props> = ({ address }) => {
  const { chain } = useWalletChain();
  const canBridge =
    chain === Chain.BASE &&
    CHAIN_ID[chain] === 8453 &&
    USDC_ADDRESS[chain].toLowerCase() ===
      '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' &&
    isAddress(address, { strict: false }) &&
    address !== zeroAddress;

  return (
    <div className="flex flex-col gap-2">
      <div className="gap-2 flex items-center">
        <Image
          src={CHAIN_ICONS[chain]}
          alt={CHAIN_LABELS[chain]}
          height={16}
          width={16}
          className="size-4 inline-block rounded-full"
        />
        <span className="font-bold text-sm">
          Send USDC on {CHAIN_LABELS[chain]}
        </span>
      </div>
      <CopyCode code={address} toastMessage="Address copied to clipboard" />
      {canBridge && (
        <details key={address} className="ph-no-capture text-sm">
          <summary className="cursor-pointer font-medium">
            Have USDC on Arbitrum?
          </summary>
          <p className="my-2 text-xs text-muted-foreground">
            Bridge native USDC to Base. Check that the recipient matches the
            address above. Bitpont and network fees can outweigh a small
            payment. Wait for your Base balance to update before retrying.
          </p>
          <a
            href="https://www.bitpont.com/bridge/arbitrum/usdc/base/usdc/#bridgeTicket"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="ph-no-capture underline underline-offset-4"
          >
            Review bridge on Bitpont (new tab)
          </a>
        </details>
      )}
    </div>
  );
};
