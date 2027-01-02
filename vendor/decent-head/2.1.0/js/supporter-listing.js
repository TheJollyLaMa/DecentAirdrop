// Supporter token reads and one-press purchases for the About modal.
// DecentSupporterListings reuse DecentCanopy's purchase engine (js/vendor/market);
// matchesQuote/buyOneEdition follow DecentCanopy scripts/creator-sale-checkout.mjs.
import { BASE_SUPPORTER, SUPPORTER_ESCROW_ABI, resolveSupporterListing } from './supporter-purchase.js';
import { SELLER_LISTINGS_ABI, readCreatorListings } from './vendor/market/supporter-listings.mjs';
import { supporterMode, artSources } from './about.js';

export const SUPPORTER_LISTINGS = Object.freeze({
  chainId: 8453,
  collectionAddress: BASE_SUPPORTER.nft,
  minterAddress: '0x3E62Ef3E204799fFD658B37b32Ff8A359c0AF4aD',
  listingsAddress: '0x77a4D39E1926dB9870De6172aB8079c2CfA68946',
});
export const BASE_CHAIN = Object.freeze({ chainId: 8453, chainName: 'Base', rpcUrls: ['https://mainnet.base.org'],
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, blockExplorerUrls: ['https://basescan.org'] });
export const READ_RPC = 'https://base-rpc.publicnode.com';
const ZERO = '0x0000000000000000000000000000000000000000';
const NFT_ABI = ['function uri(uint256) view returns(string)'];
const ESCROW_BUY_ABI = [...SUPPORTER_ESCROW_ABI, 'function purchaseWithETH(uint256,uint256) payable', 'function purchaseWithToken(uint256,uint256)'];
const ERC20_ABI = ['function allowance(address,address) view returns (uint256)', 'function approve(address,uint256) returns (bool)',
  'function balanceOf(address) view returns (uint256)'];
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
const amount = (ethers, units, decimals) => ethers.formatUnits(units, decimals).replace(/\.0+$/, '');

export function projectKeyFor(cfg, meta, creator) {
  if (/^[a-zA-Z0-9_-]{1,50}$/.test(cfg?.projectKey || '')) return cfg.projectKey;
  const match = String(meta?.properties?.decentProjectId || '').match(/^decent-project:(0x[0-9a-fA-F]{40}):([a-zA-Z0-9_-]{1,50})$/);
  return match && same(match[1], creator) ? match[2] : null;
}

export function tokenArt(cfg = {}, meta = null) {
  const pick = (...values) => values.find(value => typeof value === 'string' && artSources(value).length) || '';
  return { front: pick(cfg.image, meta?.image, meta?.image_url),
    back: pick(cfg.back, meta?.properties?.back_image, meta?.back_image, meta?.properties?.back) };
}

export async function fetchTokenMetadata(uri, tokenId, fetchImpl = globalThis.fetch) {
  if (!uri || !fetchImpl) return null;
  const id = BigInt(tokenId).toString(16).padStart(64, '0');
  for (const url of artSources(String(uri).replaceAll('{id}', id))) {
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' });
      if (!response.ok) continue;
      const meta = await response.json();
      if (meta && typeof meta === 'object') return meta;
    } catch { /* Try the next gateway; art is optional. */ }
  }
  return null;
}

export function matchesQuote(row, q, creator, ethers, quantity = '1') {
  if (!/^[1-9]\d{0,76}$/.test(quantity) || BigInt(quantity) > BigInt(row.quantity)) return false;
  return q.listingId === row.listingId && q.tokenId === row.tokenId && q.projectKey === row.projectKey &&
    same(q.seller, row.seller || creator) && same(q.payToken, row.payToken) && q.symbol === row.symbol && q.decimals === row.decimals &&
    q.quantity === quantity && q.priceUnits === row.priceUnits && ethers.parseUnits(q.total, q.decimals) === BigInt(row.priceUnits) * BigInt(quantity) &&
    (row.proceeds == null || [['proceeds', 'sellerProceeds'], ['royalty', 'royaltyAmount'], ['fee', 'platformFee']]
      .every(([raw, formatted]) => quantity === '1' ? ethers.parseUnits(q[formatted], q.decimals) === BigInt(row[raw]) : q[raw] === row[raw]));
}

// One Buy authorizes at most one exact approval followed by one purchase.
export async function buyOneEdition(client, progress) {
  const first = await client.execute({ progress });
  if (first.completed !== 'approve') return first;
  progress('purchase', 'checking');
  return client.execute({ purchaseOnly: true, progress });
}

async function loadListed(cfg, { ethers, provider, fetchImpl, onPreview, readListings = readCreatorListings }) {
  if (cfg.listingsAddress && !same(cfg.listingsAddress, SUPPORTER_LISTINGS.listingsAddress)) throw new Error('Use the approved Base DecentSupporterListings deployment.');
  if (cfg.contract && !same(cfg.contract, SUPPORTER_LISTINGS.collectionAddress)) throw new Error('Use the Base Supporter collection for listed tokens.');
  const tokenId = String(cfg.tokenId), listingId = String(cfg.listingId);
  const market = new ethers.Contract(SUPPORTER_LISTINGS.listingsAddress, SELLER_LISTINGS_ABI, provider);
  const nft = new ethers.Contract(SUPPORTER_LISTINGS.collectionAddress, NFT_ABI, provider);
  const [listing, uri] = await Promise.all([market.getListing(listingId), nft.uri(tokenId).catch(() => '')]);
  if (!same(listing.collection, SUPPORTER_LISTINGS.collectionAddress) || String(listing.tokenId) !== tokenId) {
    throw new Error(`Listing #${listingId} is not Supporter token #${tokenId}.`);
  }
  const meta = await fetchTokenMetadata(uri, tokenId, fetchImpl);
  const info = { mode: 'listings', tokenId, listingId, creator: listing.creator, seller: listing.seller,
    name: cfg.title || meta?.name || `Supporter #${tokenId}`, art: tokenArt(cfg, meta), available: false };
  if (!listing.active || listing.quantity === 0n) return { ...info, reason: 'Sold out or not listed right now.' };
  onPreview?.(info); // Art first; the seller, fee and custody checks below take several reads.
  const projectKey = projectKeyFor(cfg, meta, listing.creator);
  if (!projectKey) return { ...info, reason: 'Project provenance is unavailable, so buying is paused.' };
  const rows = await readListings(SUPPORTER_LISTINGS, listing.creator, [projectKey], { ethers, provider, includeResales: true, exactId: listingId });
  const row = rows.find(r => r.listingId === listingId && r.tokenId === tokenId);
  if (!row) return { ...info, reason: 'This listing is not a verified project sale right now.' };
  const money = units => amount(ethers, units, row.decimals);
  return { ...info, available: true, projectKey, row, price: `${money(row.priceUnits)} ${row.symbol}`, stock: row.quantity,
    split: row.proceeds == null ? null : { seller: money(row.proceeds), royalty: money(row.royalty), fee: money(row.fee), symbol: row.symbol } };
}

async function loadEscrow(cfg, { ethers, provider, fetchImpl }) {
  const nftAddress = cfg.contract || BASE_SUPPORTER.nft, tokenId = String(cfg.tokenId);
  const escrow = new ethers.Contract(cfg.escrowAddress, SUPPORTER_ESCROW_ABI, provider);
  const { listing, listingId } = await resolveSupporterListing(escrow, String(cfg.listingId));
  if (!same(listing.nftContract, nftAddress) || String(listing.tokenId) !== tokenId) throw new Error('Listing does not match the configured Supporter token.');
  const nft = new ethers.Contract(nftAddress, NFT_ABI, provider);
  const [stock, paused, uri] = await Promise.all([escrow.getNFTBalance(nftAddress, listing.tokenId),
    escrow.paused().catch(() => false), nft.uri(listing.tokenId).catch(() => '')]);
  const meta = await fetchTokenMetadata(uri, tokenId, fetchImpl);
  const native = listing.priceETH > 0n;
  const payToken = native ? ZERO : same(listing.priceToken, ZERO) ? cfg.paymentToken || '' : listing.priceToken;
  const priceUnits = native ? listing.priceETH : listing.priceAmount;
  const asset = native ? { symbol: 'ETH', decimals: 18 } : same(payToken, BASE_SUPPORTER.usdc) ? { symbol: 'USDC', decimals: 6 } : null;
  let reason = '';
  if (paused) reason = 'Supporter sales are paused.';
  else if (!listing.active || listing.available < 1n || stock < 1n) reason = 'Sold out or not listed right now.';
  else if (!native && (!payToken || same(payToken, ZERO))) reason = 'Configure the escrow default payment token.';
  else if (cfg.expectedPriceAmount !== undefined && (native || priceUnits !== BigInt(cfg.expectedPriceAmount) ||
      !same(listing.priceToken, cfg.paymentToken || listing.priceToken))) reason = 'Listing price changed. Reload and review the listing before purchasing.';
  return { mode: 'escrow', tokenId, listingId, escrow: cfg.escrowAddress, nft: nftAddress, chain: cfg.chain || BASE_CHAIN,
    native, payToken, priceUnits: String(priceUnits), name: cfg.title || meta?.name || `Supporter #${tokenId}`, art: tokenArt(cfg, meta),
    price: asset ? `${amount(ethers, priceUnits, asset.decimals)} ${asset.symbol}` : `${priceUnits} raw token units`,
    stock: String(listing.available < stock ? listing.available : stock), available: !reason, reason };
}

async function loadUnlisted(cfg, { ethers, provider, fetchImpl }) {
  const tokenId = String(cfg.tokenId), address = cfg.contract || BASE_SUPPORTER.nft;
  const uri = await new ethers.Contract(address, NFT_ABI, provider).uri(tokenId).catch(() => '');
  const meta = await fetchTokenMetadata(uri, tokenId, fetchImpl);
  return { mode: 'unlisted', tokenId, name: cfg.title || meta?.name || `Supporter #${tokenId}`, art: tokenArt(cfg, meta),
    available: false, reason: 'Not listed for sale right now.' };
}

export async function loadSupporterToken(cfg, deps) {
  const mode = supporterMode(cfg);
  if (mode === 'soon') return { mode, available: false };
  const { ethers } = deps;
  const chainId = Number(cfg.chain?.chainId ?? 8453);
  let provider = deps.provider;
  if (!provider) {
    const request = new ethers.FetchRequest(cfg.rpcUrl || (chainId === 8453 ? READ_RPC : cfg.chain?.rpcUrls?.[0]));
    request.timeout = 15000;
    provider = new ethers.JsonRpcProvider(request, chainId, { staticNetwork: true });
  }
  try {
    const load = mode === 'escrow' ? loadEscrow : mode === 'listings' ? loadListed : loadUnlisted;
    return await load(cfg, { ...deps, provider });
  } finally { if (!deps.provider) provider.destroy(); }
}

export async function buyEscrowSupporter(info, { wallet, ethers, stage }) {
  stage(0, 'Connecting your wallet…');
  if (!wallet.snapshot().connected) await wallet.connect();
  const provider = await wallet.ensureChain(info.chain);
  const signer = await provider.getSigner(), buyer = await signer.getAddress();
  stage(0, 'Checking the listing, price and stock…');
  const escrow = new ethers.Contract(info.escrow, ESCROW_BUY_ABI, signer);
  const [listing, stock] = await Promise.all([escrow.getListing(info.listingId), escrow.getNFTBalance(info.nft, info.tokenId)]);
  const native = listing.priceETH > 0n, price = native ? listing.priceETH : listing.priceAmount;
  if (!listing.active || listing.available < 1n || stock < 1n) throw new Error('This Supporter listing is no longer available.');
  if (!same(listing.nftContract, info.nft) || String(listing.tokenId) !== info.tokenId || native !== info.native || String(price) !== info.priceUnits) {
    throw new Error('Listing or price changed. Reopen About to review the new listing.');
  }
  let tx;
  if (native) {
    stage(2, 'Confirm your purchase in your wallet.');
    tx = await escrow.purchaseWithETH(info.listingId, 1, { value: price });
  } else {
    const token = new ethers.Contract(info.payToken, ERC20_ABI, signer);
    if (await token.balanceOf(buyer) < price) throw new Error('Not enough of the payment token on Base for this purchase.');
    if (await token.allowance(buyer, info.escrow) < price) {
      stage(1, 'Approve the exact amount in your wallet.');
      const approval = await token.approve(info.escrow, price);
      stage(1, 'Waiting for Base to confirm the approval…');
      await approval.wait();
    }
    stage(2, 'Confirm your purchase in your wallet.');
    tx = await escrow.purchaseWithToken(info.listingId, 1);
  }
  stage(3, 'Purchase submitted. Waiting for Base…');
  const receipt = await tx.wait();
  return receipt?.status === 1 ? { completed: 'purchase', hash: tx.hash, blockNumber: receipt.blockNumber } : { reverted: true, hash: tx.hash };
}

export async function buyListedSupporter(info, { wallet, ethers, stage, storage = globalThis.localStorage, locks = globalThis.navigator?.locks,
  loadPurchase = () => import('./vendor/market/supporter-purchase.mjs') }) {
  if (!locks) throw new Error('This browser lacks cross-tab purchase locking. Use a current browser to buy.');
  stage(0, 'Connecting your wallet…');
  if (!wallet.snapshot().connected) await wallet.connect();
  const provider = await wallet.ensureChain(BASE_CHAIN);
  const signer = await provider.getSigner(), buyer = await signer.getAddress();
  const check = async () => {
    const [accounts, chainId] = await Promise.all([provider.send('eth_accounts', []), provider.send('eth_chainId', [])]);
    if (!wallet.snapshot().connected || !same(wallet.snapshot().address, buyer) || !same(accounts?.[0], buyer) || BigInt(chainId) !== 8453n) {
      throw new Error('Wallet or network changed. Review again on Base.');
    }
  };
  globalThis.DecentHeadEthers ||= ethers; // read by the vendored engine at import
  const { SupporterPurchase } = await loadPurchase();
  const client = new SupporterPurchase({ config: SUPPORTER_LISTINGS, creator: info.creator, projectKey: info.projectKey,
    listingId: info.listingId, quantity: '1' }, {
    provider, storage, getWallet: async () => ({ address: buyer, signer, check }),
    confirm: quote => {
      if (!matchesQuote(info.row, quote, info.creator, ethers, '1')) throw new Error('Edition, asset or price changed. Reopen About to refresh.');
      return true; // The single Buy press authorizes only this listing, one edition and the displayed price.
    },
  });
  await check();
  const progress = (step, phase) => {
    if (phase === 'checking') stage(2, 'Approval confirmed. Rechecking your purchase…');
    else if (step === 'approve') stage(1, phase === 'wallet' ? 'Approve the exact USDC amount in your wallet.' : 'Waiting for Base to confirm the approval…');
    else stage(phase === 'wallet' ? 2 : 3, phase === 'wallet' ? 'Confirm your purchase in your wallet.' : 'Purchase submitted. Verifying the Base receipt…');
  };
  const lock = `supporter-purchase:${SUPPORTER_LISTINGS.listingsAddress.toLowerCase()}:${buyer.toLowerCase()}:${info.listingId}`;
  return locks.request(lock, { ifAvailable: true }, async held => {
    if (!held) throw new Error('Another tab is checking this purchase.');
    const { session } = client.read({ address: buyer });
    if (session?.pending) {
      if (!session.pending.hash) throw new Error('An earlier wallet request for this listing is unresolved. Check your wallet activity; do not send again.');
      stage(3, 'Checking your earlier purchase on Base…');
      return client.reconcile();
    }
    if (session && session.quantity !== '1') await client.reset();
    stage(0, 'Checking the edition, price and stock…');
    return buyOneEdition(client, progress);
  });
}
