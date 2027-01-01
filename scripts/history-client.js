import { mergeEvents, readCache, scanLogs, sameAddress, splitGetLogs, writeCache } from "./airdrop-history.mjs";
import { knownToken } from "./tokens.mjs";
import { NETWORKS } from "./networks.mjs";
import { resolveName } from "./ens-client.js";

const BASE = 8453;
const SETTLED = 30; // blocks behind the head that are cached; the rest is rescanned every time
const PUBLIC_RPCS = ["https://base-rpc.publicnode.com", "https://base.gateway.tenderly.co", "https://mainnet.base.org"];
const CACHE_PREFIX = "decentairdrop.history.v1:";
const AGENCY_ENS = "decentagency.eth";
const dataUrl = name => new URL(`../data/${name}`, import.meta.url);
let publicProviders;
const tokens = new Map();
const times = new Map();

async function json(name) {
    const response = await fetch(dataUrl(name));
    if (!response.ok) throw new Error(`Could not load ${name} (${response.status}).`);
    return response.json();
}

// The wallet's own RPC first when it is on Base (usually the widest log range), then public RPCs.
function sources(walletProvider) {
    publicProviders ||= PUBLIC_RPCS.map(url => new ethers.providers.StaticJsonRpcProvider(url, BASE));
    return [...(walletProvider ? [walletProvider] : []), ...publicProviders];
}

async function anySource(list, work) {
    let last;
    for (const provider of list) {
        try { return await work(provider); } catch (error) { last = error; }
    }
    throw last;
}

export async function loadHistory({ walletProvider, onProgress } = {}) {
    const network = NETWORKS[BASE];
    const [snapshot, abi, deployment] = await Promise.all([json("airdrop-history.json"), json("Airdrop.json"), json("deployment.json")]);
    const usable = snapshot.chainId === BASE && sameAddress(snapshot.contract, network.address);
    const iface = new ethers.utils.Interface(abi);
    const decode = log => {
        try {
            const parsed = iface.parseLog(log);
            return { name: parsed.name, args: parsed.args };
        } catch { return null; }
    };
    const topics = [[iface.getEventTopic("NativeAirdropSent"), iface.getEventTopic("TokenAirdropSent")]];
    const list = sources(walletProvider);
    const getLogs = (from, to) => anySource(list, provider =>
        splitGetLogs((a, b) => provider.getLogs({ address: network.address, fromBlock: a, toBlock: b, topics }), from, to));

    const cacheKey = `${CACHE_PREFIX}${network.address.toLowerCase()}`;
    const cached = readCache(localStorage, cacheKey);
    const baseEvents = usable ? snapshot.events : [];
    let known = usable ? snapshot.toBlock : deployment.blockNumber - 1;
    let events = baseEvents;
    if (cached && cached.toBlock >= known) {
        events = mergeEvents(baseEvents, cached.events);
        known = cached.toBlock;
    }
    const head = await anySource(list, provider => provider.getBlockNumber());
    const settled = head - SETTLED;
    const scan = (from, to) => scanLogs({ getLogs, decode, from, to, span: 49000, concurrency: 3, onProgress });
    let notice = null;
    try {
        if (settled > known) {
            events = mergeEvents(events, await scan(known + 1, settled));
            known = settled;
            writeCache(localStorage, cacheKey, { toBlock: known, events: events.filter(event => event.block > (usable ? snapshot.toBlock : 0)) });
        }
        events = mergeEvents(events, await scan(known + 1, head));
    } catch (error) {
        notice = `Live scan unavailable (${error?.shortMessage || error?.message || "network error"}). Showing airdrops through block ${known.toLocaleString("en-US")}.`;
    }
    return { events, head, throughBlock: notice ? known : head, notice, snapshotBlock: usable ? snapshot.toBlock : null };
}

// The contract owner plus whatever decentagency.eth points to. Read-only display gating, not a permission.
export async function agencyAddresses(walletProvider) {
    const network = NETWORKS[BASE];
    const abi = ["function owner() view returns (address)"];
    const [owner, ens] = await Promise.allSettled([
        anySource(sources(walletProvider), provider => new ethers.Contract(network.address, abi, provider).owner()),
        resolveName(AGENCY_ENS)
    ]);
    return { owner: owner.value || null, ensAddress: ens.value || null };
}

const ERC20 = ["function symbol() view returns (string)", "function decimals() view returns (uint8)"];

export async function tokenInfo(address) {
    const known = knownToken(address);
    if (known) return known;
    const key = address.toLowerCase();
    if (!tokens.has(key)) {
        tokens.set(key, anySource(sources(null), async provider => {
            const contract = new ethers.Contract(address, ERC20, provider);
            const [symbol, decimals] = await Promise.all([contract.symbol(), contract.decimals()]);
            return { address, symbol: String(symbol).slice(0, 12), decimals: Number(decimals) };
        }).catch(() => null));
    }
    return tokens.get(key);
}

export function blockTime(block) {
    if (!times.has(block)) {
        times.set(block, anySource(sources(null), provider => provider.getBlock(block))
            .then(result => (result?.timestamp ? result.timestamp * 1000 : null))
            .catch(() => null));
    }
    return times.get(block);
}
