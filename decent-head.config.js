window.DECENT_CONFIG = {
  version: '2.1.0', appName: 'Decent Airdrop', subtitle: '',
  captions: { ipfs: false, wallet: false },
  chain: null, ens: { enabled: false },
  art: { titleIcon: './assets/umbrella_transparent.png', titleEnds: ['', ''] },
  theme: { accent: '#36f4ff', 'accent-2': '#ff39f0', 'bg-1': '#02040b', 'bg-2': '#07151c', 'bg-3': '#150921' },
  about: { title: 'About DecentAirdrop', icon: '🪂', image: './assets/umbrella_transparent.png',
    summary: 'Send the same mix of Ommm, USDC and optional ETH to many wallets on Base in one distribution.',
    steps: [
      { icon: '🪙', title: 'Pick tokens', body: 'Ommm, USDC or ETH on Base. Amounts are per wallet.',
        more: 'Exact decimal amounts scaled by each token\'s real decimals, never floating point. 1 Ommm and 2 USDC to two wallets costs 2 Ommm and 4 USDC, plus gas.' },
      { icon: '👥', title: 'Add wallets', body: 'Paste addresses or name.eth. Past recipients re-add in one press.',
        more: 'ENS names resolve read-only on Ethereum mainnet; the review shows name → address. Recipient lists are never uploaded: choosing Pinata or Kubo in the header only checks that connection.' },
      { icon: '🔍', title: 'Prepare and review', body: 'Prepare only checks totals. Nothing is sent.',
        more: 'Connecting does not approve or send funds. Preparation is read-only: not a simulation or a balance reservation. Re-review recipients, amounts and network after any account or chain change.' },
      { icon: '🚀', title: 'Send on Base', body: 'One distribution through DecentAirdropV1, straight to each wallet.',
        more: 'Send checks the contract bytecode, balances, account and chain, asks for exact token approvals, simulates, then waits for a successful receipt. Gas is additional; earlier approvals can remain after a failed or cancelled send. The contract holds nothing. Not a bridge or a token safety review.' },
    ] },
  ipfsAdapter: { version: 1, label: 'Airdrop storage gates', capabilities: {},
    getStatus: async () => ({ backup: { state: 'unavailable', detail: 'No validated recipient-list backup adapter. No upload occurred.' } }) },
  links: [
    { icon: '📜', label: 'Contract on BaseScan', url: 'https://basescan.org/address/0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961#code' },
    { icon: '⌘', label: 'Project source', url: 'https://github.com/TheJollyLaMa/DecentAirdrop' },
  ],
  relatedDapps: [
    { label: 'DecentCanopy', url: 'https://thejollylama.github.io/DecentCanopy/' },
    { label: 'DecentBaskets', url: 'https://thejollylama.github.io/DecentBaskets/' },
  ],
  // No Supporter token yet (TheJollyLaMa/DecentAirdrop#11): shows the coming-soon slot.
  // Once it is listed, replace this line with its DecentSupporterListings ids, e.g.
  // supporterDnft: { tokenId: '92', listingId: '9' },
  supporterDnft: { trackUrl: 'https://github.com/TheJollyLaMa/DecentAirdrop/issues/11' },
};
