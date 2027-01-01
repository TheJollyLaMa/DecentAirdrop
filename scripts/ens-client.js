import { sameAddress } from "./airdrop-history.mjs";

// ENS lives on Ethereum mainnet even though every airdrop runs on Base. Reads only; nothing is signed.
const RPCS = ["https://ethereum-rpc.publicnode.com", "https://cloudflare-eth.com"];
const NAMES_KEY = "decentairdrop.names.v1";
const LOOKUP_KEY = "decentairdrop.reverse.v1";
const DAY = 86_400_000;
let providers;
const forward = new Map();

const readJson = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
};
const writeJson = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked: names just are not remembered */ }
};

async function withFallback(work) {
    providers ||= RPCS.map(url => new ethers.providers.StaticJsonRpcProvider(url, 1));
    let last;
    for (const provider of providers) {
        try { return await work(provider); } catch (error) { last = error; }
    }
    throw last;
}

export function resolveName(name) {
    const key = name.trim().toLowerCase();
    if (!forward.has(key)) {
        const pending = withFallback(provider => provider.resolveName(key));
        forward.set(key, pending);
        pending.catch(() => forward.delete(key));
    }
    return forward.get(key);
}

export const rememberedNames = () => readJson(NAMES_KEY, {});

export function rememberNames(additions) {
    if (Object.keys(additions).length) writeJson(NAMES_KEY, { ...rememberedNames(), ...additions });
}

// A reverse record only counts when the name resolves back to the same wallet.
export async function lookupName(address) {
    const key = address.toLowerCase();
    const known = rememberedNames()[key];
    if (known) return known;
    const cache = readJson(LOOKUP_KEY, {});
    const hit = cache[key];
    if (hit && Date.now() - hit.at < (hit.name ? 7 : 1) * DAY) return hit.name;
    let name = null;
    try {
        const reverse = await withFallback(provider => provider.lookupAddress(address));
        if (reverse && sameAddress(await resolveName(reverse), address)) name = reverse;
    } catch {
        return null;
    }
    writeJson(LOOKUP_KEY, { ...readJson(LOOKUP_KEY, {}), [key]: { name, at: Date.now() } });
    return name;
}
