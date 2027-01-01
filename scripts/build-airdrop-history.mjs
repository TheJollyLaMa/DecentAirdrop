// Rebuilds data/airdrop-history.json: every airdrop event from the deploy block to a settled block.
// The app reads this snapshot and only scans the blocks after it, so old ranges never need an archive RPC.
//   BASE_RPC_URL=<your own Base RPC> node scripts/build-airdrop-history.mjs
//   node scripts/build-airdrop-history.mjs --logs logs.json --to-block N   (logs from `alchemy evm logs`)
import { readFileSync, writeFileSync } from "node:fs";
import { Interface, JsonRpcProvider } from "ethers";
import { normalizeEvent, scanLogs } from "./airdrop-history.mjs";

const SETTLED = 30;
const root = new URL("../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const deployment = read("data/deployment.json");
const iface = new Interface(read("data/Airdrop.json"));
const decode = log => {
    const parsed = iface.parseLog({ topics: log.topics, data: log.data });
    return parsed && { name: parsed.name, args: parsed.args };
};
const option = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null;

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
    if (!process.env.BASE_RPC_URL) throw new Error("Set BASE_RPC_URL to an archive-capable Base RPC, or pass --logs.");
    const provider = new JsonRpcProvider(process.env.BASE_RPC_URL, 8453, { staticNetwork: true });
    toBlock = (await provider.getBlockNumber()) - SETTLED;
    events = await scanLogs({
        decode, from: deployment.blockNumber, to: toBlock,
        getLogs: (from, to) => provider.getLogs({ address: deployment.address, fromBlock: from, toBlock: to }),
        onProgress: (done, total) => process.stderr.write(`\r${done}/${total} ranges`)
    });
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
