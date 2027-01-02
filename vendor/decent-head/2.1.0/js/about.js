import { safeURL } from './ui.js';

const STEP_ICONS = ['✦', '◈', '✧', '⟡', '❖', '✺'];
const text = value => (typeof value === 'string' ? value : value == null ? '' : String(value)).trim();
const uint = value => /^(0|[1-9]\d{0,77})$/.test(text(value));

// `about.steps` is the illustrated walkthrough. Older configs only have
// `about.sections`; they become steps so no About section is ever collapsed.
export function aboutSteps(about = {}) {
  const list = Array.isArray(about.steps) && about.steps.length ? about.steps : Array.isArray(about.sections) ? about.sections : [];
  return list.filter(step => step && typeof step === 'object').slice(0, 8).map((step, index) => ({
    icon: text(step.icon) || STEP_ICONS[index % STEP_ICONS.length],
    image: safeURL(step.image),
    title: text(step.title),
    body: text(step.body ?? step.text),
    more: text(step.more),
  })).filter(step => step.title || step.body);
}

export function aboutLinks(items) {
  return (Array.isArray(items) ? items : []).flatMap(item => {
    const url = safeURL(item?.url);
    return url ? [{ url, label: text(item.label || item.title) || url, icon: text(item.icon) }] : [];
  });
}

// soon: no token yet · listings: DecentSupporterListings · escrow: legacy
// v2.0 escrow config · unlisted: a token without a listing to buy from.
export function supporterMode(cfg) {
  if (!cfg || typeof cfg !== 'object' || !uint(cfg.tokenId)) return 'soon';
  if (!uint(cfg.listingId)) return 'unlisted';
  return cfg.escrowAddress ? 'escrow' : 'listings';
}

// Public IPFS art tries a CORS-friendly gateway first, then the others.
export function artSources(value) {
  const url = text(value);
  const ipfs = url.match(/^ipfs:\/\/(?:ipfs\/)?([^?#]+)/i) || url.match(/^https:\/\/[^/]+\/ipfs\/([^?#]+)/i);
  if (ipfs) return ['https://gateway.pinata.cloud/ipfs/', 'https://dweb.link/ipfs/', 'https://ipfs.io/ipfs/'].map(gateway => gateway + ipfs[1]);
  const safe = safeURL(url);
  return safe && !safe.startsWith('ipfs:') ? [safe] : [];
}

// Wallet fallback: first 6 characters, four ENS/ETH Breathe icons, last 4.
export function walletParts(address, ensName) {
  const name = text(ensName);
  if (name) return { name };
  const value = text(address);
  return /^0x[0-9a-fA-F]{40}$/.test(value) ? { head: value.slice(0, 6), tail: value.slice(-4), address: value } : null;
}
