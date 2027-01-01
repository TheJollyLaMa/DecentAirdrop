import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  agencyTotals, airdropsFrom, blockRanges, groupAirdrops, isAgencyWallet, mergeEvents, readCache, recipientBook, refreshStart, splitGetLogs, writeCache
} from '../scripts/airdrop-history.mjs';

const A = '0x' + 'a'.repeat(40);
const B = '0x' + 'b'.repeat(40);
const C = '0x' + 'c'.repeat(40);
const TOKEN = '0x' + 'd'.repeat(40);
const native = (tx, block, sender, recipients, amount, campaign = '') => ({ name: 'NativeAirdropSent', tx, block, logIndex: 0, sender, recipients, amount, campaign });
const erc20 = (tx, block, sender, recipients, amounts, logIndex = 1, campaign = '') => ({ name: 'TokenAirdropSent', tx, block, logIndex, sender, recipients, token: TOKEN, amounts, campaign });

test('block ranges cover the span without overlap', () => {
  assert.deepEqual(blockRanges(10, 25, 6), [[10, 15], [16, 21], [22, 25]]);
  assert.deepEqual(blockRanges(10, 9, 6), []);
});

test('range errors split the query; rate limits and archive errors do not', async () => {
  const calls = [];
  const capped = async (from, to) => {
    calls.push([from, to]);
    if (to - from + 1 > 1000) throw new Error('query exceeds max block range 1000');
    return [{ from }];
  };
  const logs = await splitGetLogs(capped, 0, 3999, 100);
  assert.equal(logs.length, 4);
  await assert.rejects(splitGetLogs(async () => { throw new Error('429 Too Many Requests: range limit'); }, 0, 99999), /429/);
  await assert.rejects(splitGetLogs(async () => { throw new Error('missing trie node'); }, 0, 99999), /missing trie node/);
});

test('native and token events from one transaction form one airdrop', () => {
  const drops = groupAirdrops([
    native('0x1', 100, A, [B, C], '5', 'Launch'),
    erc20('0x1', 100, A, [B, C], ['30', '70'], 1, 'Launch'),
    erc20('0x2', 200, B, [C], ['9'])
  ]);
  assert.equal(drops.length, 2);
  assert.deepEqual(drops.map(drop => drop.tx), ['0x2', '0x1']);
  const first = drops[1];
  assert.deepEqual(first.native, { each: '5', total: '10' });
  assert.deepEqual(first.tokens, [{ token: TOKEN, amounts: ['30', '70'], total: '100' }]);
  assert.equal(first.campaign, 'Launch');
});

test('a wallet only sees its own airdrops, case-insensitively', () => {
  const drops = groupAirdrops([native('0x1', 1, A, [C], '1'), native('0x2', 2, B, [C], '1')]);
  assert.deepEqual(airdropsFrom(drops, A.toUpperCase().replace('0X', '0x')).map(drop => drop.tx), ['0x1']);
});

test('the recipient book lists each wallet once with its drop count and newest first', () => {
  const drops = groupAirdrops([native('0x1', 1, A, [B, C], '1'), native('0x2', 5, A, [B], '1')]);
  const book = recipientBook(drops);
  assert.deepEqual(book.map(row => [row.address, row.drops, row.last.block]), [[B, 2, 5], [C, 1, 1]]);
});

test('agency totals span every sender', () => {
  const totals = agencyTotals(groupAirdrops([
    native('0x1', 1, A, [B, C], '2'),
    erc20('0x2', 2, B, [C], ['9']),
    erc20('0x3', 3, C, [A], ['1'])
  ]));
  assert.deepEqual({ ...totals, tokens: totals.tokens.map(t => [t.token, String(t.total)]) },
    { airdrops: 3, senders: 3, recipients: 3, native: totals.native, tokens: [[TOKEN, '10']] });
  assert.equal(String(totals.native), '4');
});

test('the agency section opens for the owner or the resolved ENS wallet only', () => {
  const agency = { owner: A, ensAddress: B };
  assert.equal(isAgencyWallet(A.toUpperCase().replace('0X', '0x'), agency), true);
  assert.equal(isAgencyWallet(B, agency), true);
  assert.equal(isAgencyWallet(C, agency), false);
  assert.equal(isAgencyWallet(C, {}), false);
});

test('merged events drop duplicates and stay in chain order', () => {
  const merged = mergeEvents([native('0x2', 9, A, [B], '1'), native('0x1', 3, A, [B], '1')], [native('0x1', 3, A, [B], '1')]);
  assert.deepEqual(merged.map(event => event.tx), ['0x1', '0x2']);
});

test('history cache round-trips and ignores corrupt or blocked storage', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  writeCache(storage, 'k', { toBlock: 10, events: [] });
  assert.deepEqual(readCache(storage, 'k'), { toBlock: 10, events: [] });
  store.set('bad', '{nope');
  assert.equal(readCache(storage, 'bad'), null);
  assert.equal(readCache(undefined, 'k'), null);
  assert.doesNotThrow(() => writeCache({ setItem() { throw new Error('quota'); } }, 'k', {}));
});

test('snapshot refreshes continue after a matching snapshot and restart otherwise', () => {
  const deployment = { chainId: 8453, address: A, blockNumber: 100 };
  const previous = { format: 'decent-airdrop-history-v1', chainId: 8453, contract: A.toUpperCase().replace('0X', '0x'), fromBlock: 100, toBlock: 500, events: [native('0x1', 200, A, [B], '1')] };
  assert.deepEqual(refreshStart(previous, deployment), { from: 501, events: previous.events });
  assert.deepEqual(refreshStart({ ...previous, contract: B }, deployment), { from: 100, events: [] });
  assert.deepEqual(refreshStart({ ...previous, fromBlock: 300 }, deployment), { from: 100, events: [] });
  assert.deepEqual(refreshStart(previous, deployment, { full: true }), { from: 100, events: [] });
  assert.deepEqual(refreshStart(null, deployment), { from: 100, events: [] });
});
