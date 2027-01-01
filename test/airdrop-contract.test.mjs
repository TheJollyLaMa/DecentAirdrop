import { before, after, beforeEach, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ganache from 'ganache';
import { BrowserProvider, ContractFactory, Contract, ZeroAddress } from 'ethers';
import { compile } from '../scripts/compile.mjs';
import { prepareAirdrop } from '../scripts/airdrop-plan.mjs';
import { agencyTotals, airdropsFrom, groupAirdrops, recipientBook, scanLogs } from '../scripts/airdrop-history.mjs';

const artifact = name => JSON.parse(fs.readFileSync(`build/${name}.json`));
let chain, provider, signers, addrs, airdrop, token, snapshot;
const deploy = async (name, signer = signers[0]) => {
  const a = artifact(name);
  const contract = await new ContractFactory(a.abi, a.bytecode, signer).deploy();
  await contract.waitForDeployment();
  return contract;
};
const mined = async tx => (await tx).wait();
const balance = async account => BigInt(await provider.send('eth_getBalance', [account, 'latest']));

before(async () => {
  compile();
  chain = ganache.provider({ logging: { quiet: true }, chain: { chainId: 31337, hardfork: 'shanghai' },
    wallet: { deterministic: true, totalAccounts: 5 } });
  provider = new BrowserProvider(chain, undefined, { cacheTimeout: -1 });
  provider.pollingInterval = 10;
  signers = await Promise.all([0, 1, 2, 3].map(n => provider.getSigner(n)));
  addrs = await Promise.all(signers.map(s => s.getAddress()));
  airdrop = await deploy('DecentAirdropV1');
  token = await deploy('TestToken');
  await mined(token.mint(addrs[0], 1000n));
  await mined(token.approve(airdrop.target, 1000n));
});
after(async () => { provider?.destroy(); await chain?.disconnect(); });
beforeEach(async () => { snapshot = await provider.send('evm_snapshot', []); });
afterEach(async () => { await provider.send('evm_revert', [snapshot]); });

test('frontend ABI matches the deployed contract interface', () => {
  const app = JSON.parse(fs.readFileSync('data/Airdrop.json'));
  const sig = abi => new Contract(ZeroAddress, abi).interface;
  for (const name of ['sendAirdrop', 'owner']) {
    assert.equal(sig(app).getFunction(name).format('full'), sig(artifact('DecentAirdropV1').abi).getFunction(name).format('full'));
  }
  for (const name of ['NativeAirdropSent', 'TokenAirdropSent']) {
    assert.equal(sig(app).getEvent(name).topicHash, sig(artifact('DecentAirdropV1').abi).getEvent(name).topicHash);
    assert.equal(sig(app).getEvent(name).format('full'), sig(artifact('DecentAirdropV1').abi).getEvent(name).format('full'));
  }
});

test('token and native airdrop pass straight through to recipients', async () => {
  const [, a, b] = addrs;
  const before = [await balance(a), await balance(b)];
  const receipt = await mined(airdrop.sendAirdrop([a, b], [token.target], [[30n, 70n]], 5n, 'Base launch', { value: 10n }));
  assert.equal(await token.balanceOf(a), 30n);
  assert.equal(await token.balanceOf(b), 70n);
  assert.equal(await token.balanceOf(airdrop.target), 0n);
  assert.equal(await balance(a), before[0] + 5n);
  assert.equal(await balance(b), before[1] + 5n);
  assert.equal(await balance(airdrop.target), 0n);
  const names = receipt.logs.map(log => airdrop.interface.parseLog(log)?.name);
  assert.deepEqual(names, ['TokenAirdropSent', 'NativeAirdropSent']);
});

test('two-token browser plan pays both wallets exactly or rolls back both rows', async () => {
  const [owner, a, b] = addrs;
  const second = await deploy('TestToken');
  const plan = prepareAirdrop({ campaign: 'Pair', wallets: [a, b], nativeAmount: '', tokens: [
    { address: token.target, decimals: 18, amount: '1.000000000000000001' },
    { address: second.target, decimals: 6, amount: '2.125001' }
  ] });
  for (const [i, asset] of [token, second].entries()) {
    const { total } = plan.approvals[i];
    await mined(asset.mint(owner, total));
    await mined(asset.approve(airdrop.target, total));
  }
  const send = () => mined(airdrop.sendAirdrop(plan.wallets, plan.tokenAddresses, plan.tokenAmounts,
    plan.nativeAmount, plan.campaign, { gasLimit: 1000000 }));
  await mined(second.configure(true, false));
  await assert.rejects(send(), /revert/i);
  for (const recipient of [a, b]) assert.equal(await token.balanceOf(recipient), 0n);
  await mined(second.configure(false, false));
  await send();
  for (const recipient of [a, b]) {
    assert.equal(await token.balanceOf(recipient), 1000000000000000001n);
    assert.equal(await second.balanceOf(recipient), 2125001n);
  }
});

test('malformed or unfunded airdrops revert atomically', async () => {
  const [, a, b] = addrs;
  const bad = [
    () => airdrop.sendAirdrop([], [], [], 1n, 'x'),
    () => airdrop.sendAirdrop([a], [], [], 1n, ''),
    () => airdrop.sendAirdrop([a], [], [], 0n, 'x'),
    () => airdrop.sendAirdrop([a, b], [], [], 1n, 'x', { value: 1n }),
    () => airdrop.sendAirdrop([ZeroAddress], [], [], 1n, 'x', { value: 1n }),
    () => airdrop.sendAirdrop([a], [token.target], [], 0n, 'x'),
    () => airdrop.sendAirdrop([a, b], [token.target], [[1n]], 0n, 'x'),
    () => airdrop.sendAirdrop([a], [token.target], [[0n]], 0n, 'x'),
    () => airdrop.sendAirdrop([a], [addrs[3]], [[1n]], 0n, 'x'),
    () => airdrop.sendAirdrop([a, b], [token.target], [[600n, 600n]], 0n, 'x'),
  ];
  for (const call of bad) await assert.rejects(call);
  assert.equal(await token.balanceOf(addrs[0]), 1000n);
});

test('a rejecting native recipient reverts the whole airdrop', async () => {
  const receiver = await deploy('Receiver');
  await mined(receiver.configure(true, ZeroAddress, '0x'));
  await assert.rejects(() => airdrop.sendAirdrop([addrs[1], receiver.target], [token.target], [[1n, 1n]], 1n, 'x', { value: 2n }));
  assert.equal(await token.balanceOf(addrs[1]), 0n);
});

test('owner-only prototype recovery and ownership transfer', async () => {
  await mined(token.mint(airdrop.target, 9n));
  await assert.rejects(() => airdrop.connect(signers[1]).recoverPrototype(token.target, addrs[1], 9n));
  await mined(airdrop.recoverPrototype(token.target, addrs[2], 9n));
  assert.equal(await token.balanceOf(addrs[2]), 9n);
  await assert.rejects(() => airdrop.connect(signers[1]).transferOwnership(addrs[1]));
  await mined(airdrop.transferOwnership(addrs[1]));
  assert.equal(await airdrop.owner(), addrs[1]);
});

test('real contract logs become the history, recipient book and agency totals the UI shows', async () => {
  const [owner, a, b] = addrs;
  const head = await provider.getBlockNumber();
  await mined(airdrop.sendAirdrop([a, b], [token.target], [[30n, 70n]], 5n, 'Base launch', { value: 10n }));
  await mined(airdrop.sendAirdrop([a], [], [], 7n, 'Thanks', { value: 7n }));
  const decode = log => { const parsed = airdrop.interface.parseLog(log); return parsed && { name: parsed.name, args: parsed.args }; };
  const getLogs = (from, to) => provider.getLogs({ address: airdrop.target, fromBlock: from, toBlock: to });
  const events = await scanLogs({ getLogs, decode, from: head + 1, to: await provider.getBlockNumber(), span: 1 });
  const drops = groupAirdrops(events);
  assert.deepEqual(drops.map(drop => drop.campaign), ['Thanks', 'Base launch']);
  const launch = drops[1];
  assert.deepEqual(launch.native, { each: '5', total: '10' });
  assert.equal(launch.tokens[0].token, token.target.toLowerCase());
  assert.deepEqual(launch.tokens[0].amounts, ['30', '70']);
  assert.deepEqual(airdropsFrom(drops, owner).length, 2);
  assert.deepEqual(recipientBook(airdropsFrom(drops, owner)).map(row => [row.address, row.drops]), [[a.toLowerCase(), 2], [b.toLowerCase(), 1]]);
  assert.equal(agencyTotals(drops).airdrops, 2);
});
