// Refreshes data/airdrop-history.json: every airdrop event from the deploy block to a settled block.
// The app reads this snapshot and only scans the blocks after it, so old ranges never need an archive RPC.
// By default it continues from the committed snapshot, which public RPCs can serve (no key needed).
//   node scripts/build-airdrop-history.mjs                       (BASE_RPC_URL=<your RPC> is optional)
//   node scripts/build-airdrop-history.mjs --min-advance 800000  (skip the write unless events or ~2 days of blocks are new)
//   BASE_RPC_URL=<archive RPC> node scripts/build-airdrop-history.mjs --full
//   node scripts/build-airdrop-history.mjs --logs logs.json --to-block N   (logs from `alchemy evm logs`)
import { readFileSync, writeFileSync } from "node:fs";
import { Interface, JsonRpcProvider } from "ethers";
import { mergeEvents, normalizeEvent, refreshStart, scanLogs, splitGetLogs } from "./airdrop-history.mjs";

const SETTLED = 30;
// Same public Base RPCs the browser falls back to in scripts/history-client.js.
const PUBLIC_RPCS = ["https://base-rpc.publicnode.com", "https://base.gateway.tenderly.co", "https://mainnet.base.org"];
const root = new URL("../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const deployment = read("data/deployment.json");
const iface = new Interface(read("data/Airdrop.json"));
const decode = log => {
    const parsed = iface.parseLog({ topics: log.topics, data: log.data });
    return parsed && { name: parsed.name, args: parsed.args };
};
const option = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null;
let previous = null;
try { previous = read("data/airdrop-history.json"); } catch { /* first build */ }

let events;
let toBlock;
if (option("--logs")) {
    toBlock = Number(option("--to-block"));
    if (!Number.isSafeInteger(toBlock)) throw new Error("--logs needs --to-block <number>.");
    const file = JSON.parse(readFileSync(option("--logs"), "utf8"));
    const logs = (Array.isArray(file) ? file : file.logs).map(log => ({
        ...log, blockNumber: Number(log.blockNumber), logIndex: Number(log.logIndex)
    }));
    events = logs.map(log => normalizeEvent(log, decode(log))).filter(Boolean);
} else {
    const urls = process.env.BASE_RPC_URL ? [process.env.BASE_RPC_URL, ...PUBLIC_RPCS] : PUBLIC_RPCS;
    const providers = urls.map(url => new JsonRpcProvider(url, 8453, { staticNetwork: true, batchMaxCount: 1 }));
    const anySource = async work => {
        let last;
        for (const provider of providers) {
            try { return await work(provider); } catch (error) { last = error; }
        }
        throw last;
    };
    const start = refreshStart(previous, deployment, { full: process.argv.includes("--full") });
    toBlock = (await anySource(provider => provider.getBlockNumber())) - SETTLED;
    console.log(`Scanning blocks ${start.from} to ${toBlock}${start.events.length ? ` after ${start.events.length} known events` : ""}.`);
    const found = await scanLogs({
        decode, from: start.from, to: toBlock, concurrency: 2,
        getLogs: (from, to) => anySource(provider => splitGetLogs((a, b) =>
            provider.getLogs({ address: deployment.address, fromBlock: a, toBlock: b }), from, to)),
        onProgress: (done, total) => process.stderr.write(`\r${done}/${total} ranges`)
    });
    events = mergeEvents(start.events, found);
    const minAdvance = Number(option("--min-advance") || 0);
    const advance = previous ? toBlock - previous.toBlock : Infinity;
    if (!found.length && advance < minAdvance) {
        console.log(`\nNo new airdrops and only ${advance} new blocks (< ${minAdvance}); snapshot left as is.`);
        process.exit(0);
    }
}
const snapshot = {
    format: "decent-airdrop-history-v1",
    chainId: deployment.chainId,
    contract: deployment.address,
    fromBlock: deployment.blockNumber,
    toBlock,
    events
};
writeFileSync(new URL("data/airdrop-history.json", root), `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`\nSnapshot: ${events.length} airdrop events from block ${snapshot.fromBlock} to ${toBlock}.`);
