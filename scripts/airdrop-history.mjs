// Pure history helpers shared by the browser and the snapshot builder. No network, no globals.
export const EVENT_NAMES = Object.freeze(["NativeAirdropSent", "TokenAirdropSent"]);
const RANGE_ERROR = /range|too large|exceed|limit of|10000|10,000|maximum|more than|too many results/i;
const RATE_ERROR = /rate limit|too many requests|request limit|compute units|capacity|429/i;

export const lower = value => String(value).toLowerCase();
export const sameAddress = (a, b) => !!a && !!b && lower(a) === lower(b);

export function blockRanges(from, to, span) {
    const ranges = [];
    for (let start = from; start <= to; start += span) ranges.push([start, Math.min(to, start + span - 1)]);
    return ranges;
}

// Providers cap eth_getLogs ranges differently. Halve on a range error; a rate limit is not a range error.
export async function splitGetLogs(get, from, to, minSpan = 512) {
    try {
        return await get(from, to);
    } catch (error) {
        const text = `${error?.shortMessage || ""} ${error?.message || ""} ${error?.body || ""}`;
        if (to - from + 1 <= minSpan || RATE_ERROR.test(text) || !RANGE_ERROR.test(text)) throw error;
        const middle = Math.floor((from + to) / 2);
        return [...await splitGetLogs(get, from, middle, minSpan), ...await splitGetLogs(get, middle + 1, to, minSpan)];
    }
}

export async function mapPool(items, limit, work) {
    const out = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            out[index] = await work(items[index], index);
        }
    }));
    return out;
}

// decode(log) returns { name, args } for a known event or null. Amounts become decimal strings.
export function normalizeEvent(log, decoded) {
    if (!decoded || !EVENT_NAMES.includes(decoded.name)) return null;
    const { args } = decoded;
    const base = {
        name: decoded.name,
        tx: lower(log.transactionHash),
        block: Number(log.blockNumber),
        logIndex: Number(log.logIndex ?? log.index ?? 0),
        sender: lower(args.sender),
        recipients: Array.from(args.recipients, lower),
        campaign: String(args.campaignName ?? "")
    };
    return decoded.name === "NativeAirdropSent"
        ? { ...base, amount: String(args.amount) }
        : { ...base, token: lower(args.token), amounts: Array.from(args.amounts, String) };
}

export function mergeEvents(...lists) {
    const seen = new Map();
    for (const event of lists.flat()) seen.set(`${event.tx}:${event.logIndex}`, event);
    return [...seen.values()].sort((a, b) => a.block - b.block || a.logIndex - b.logIndex);
}

// Where a snapshot rebuild starts: right after a matching previous snapshot, or at the deploy block.
// Public RPCs only serve recent logs, so continuing from the last snapshot keeps refreshes archive-free.
export function refreshStart(previous, deployment, { full = false } = {}) {
    const matches = !full && previous?.format === "decent-airdrop-history-v1" && previous.chainId === deployment.chainId
        && sameAddress(previous.contract, deployment.address) && previous.fromBlock === deployment.blockNumber
        && Number.isSafeInteger(previous.toBlock) && Array.isArray(previous.events);
    return matches
        ? { from: previous.toBlock + 1, events: previous.events }
        : { from: deployment.blockNumber, events: [] };
}

export async function scanLogs({ getLogs, decode, from, to, span = 49000, concurrency = 4, onProgress }) {
    if (to < from) return [];
    const ranges = blockRanges(from, to, span);
    let done = 0;
    const chunks = await mapPool(ranges, concurrency, async ([start, end]) => {
        const logs = await splitGetLogs(getLogs, start, end);
        onProgress?.(++done, ranges.length);
        return logs.map(log => normalizeEvent(log, decode(log))).filter(Boolean);
    });
    return mergeEvents(...chunks);
}

// One sendAirdrop call emits one native event (when ETH is sent) and one event per token.
export function groupAirdrops(events) {
    const byTx = new Map();
    for (const event of events) {
        const drop = byTx.get(event.tx) || {
            tx: event.tx, block: event.block, logIndex: event.logIndex, sender: event.sender,
            campaign: event.campaign, recipients: event.recipients, native: null, tokens: []
        };
        if (event.name === "NativeAirdropSent") {
            drop.native = { each: event.amount, total: String(BigInt(event.amount) * BigInt(event.recipients.length)) };
        } else {
            drop.tokens.push({
                token: event.token, amounts: event.amounts,
                total: String(event.amounts.reduce((sum, value) => sum + BigInt(value), 0n))
            });
        }
        if (event.recipients.length > drop.recipients.length) drop.recipients = event.recipients;
        byTx.set(event.tx, drop);
    }
    return [...byTx.values()].sort((a, b) => b.block - a.block || b.logIndex - a.logIndex);
}

export const airdropsFrom = (drops, account) => drops.filter(drop => sameAddress(drop.sender, account));

// Everyone this wallet has dropped to, newest first.
export function recipientBook(drops) {
    const book = new Map();
    for (const drop of drops) {
        for (const address of new Set(drop.recipients)) {
            const row = book.get(address) || { address, drops: 0, last: drop };
            row.drops += 1;
            book.set(address, row);
        }
    }
    return [...book.values()].sort((a, b) => b.last.block - a.last.block || a.address.localeCompare(b.address));
}

export function agencyTotals(drops) {
    const tokens = new Map();
    let native = 0n;
    for (const drop of drops) {
        if (drop.native) native += BigInt(drop.native.total);
        for (const item of drop.tokens) tokens.set(item.token, (tokens.get(item.token) || 0n) + BigInt(item.total));
    }
    return {
        airdrops: drops.length,
        senders: new Set(drops.map(drop => drop.sender)).size,
        recipients: new Set(drops.flatMap(drop => drop.recipients)).size,
        native: String(native),
        tokens: [...tokens].map(([token, total]) => ({ token, total: String(total) }))
    };
}

// The Agency view is a read-only convenience over public events; it grants no contract authority.
export const isAgencyWallet = (account, { owner, ensAddress } = {}) => sameAddress(account, owner) || sameAddress(account, ensAddress);

export function readCache(storage, key) {
    try {
        const value = JSON.parse(storage?.getItem(key) || "null");
        return value && Array.isArray(value.events) && Number.isSafeInteger(value.toBlock) ? value : null;
    } catch { return null; }
}

export function writeCache(storage, key, value) {
    try { storage?.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked: history just reloads */ }
}
