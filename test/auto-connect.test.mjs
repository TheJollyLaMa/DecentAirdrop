import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parentWalletAddress, pickAuthorizedProvider } from '../scripts/auto-connect.mjs';

const wallet = (accounts, log = []) => ({ provider: { request: async ({ method }) => { log.push(method); return accounts; } } });

test('only an already-authorised wallet is picked, and only through eth_accounts', async () => {
  const log = [];
  const locked = wallet([], log);
  const authorised = wallet(['0x' + '1'.repeat(40)], log);
  assert.equal(await pickAuthorizedProvider([locked, authorised]), authorised.provider);
  assert.deepEqual(log, ['eth_accounts', 'eth_accounts']);
  assert.equal(await pickAuthorizedProvider([locked]), null);
});

test('the embedding page wallet decides which account may auto-connect', async () => {
  const mine = wallet(['0x' + 'A'.repeat(40)]);
  assert.equal(await pickAuthorizedProvider([mine], { hint: '0x' + 'a'.repeat(40) }), mine.provider);
  assert.equal(await pickAuthorizedProvider([mine], { hint: '0x' + 'b'.repeat(40) }), null);
});

test('a hung or failing wallet is skipped', async () => {
  const hung = { provider: { request: () => new Promise(() => {}) } };
  const broken = { provider: { request: async () => { throw new Error('locked'); } } };
  const good = wallet(['0x' + '1'.repeat(40)]);
  assert.equal(await pickAuthorizedProvider([hung, broken, good], { timeoutMs: 20 }), good.provider);
});

test('the Canopy hint is optional and survives a cross-origin parent', () => {
  const top = {};
  top.parent = top;
  assert.equal(parentWalletAddress(top), null);
  assert.equal(parentWalletAddress({ parent: { decentCanopyWallet: { address: '0xabc' } } }), '0xabc');
  const blocked = { get parent() { throw new DOMException('cross-origin', 'SecurityError'); } };
  assert.equal(parentWalletAddress(blocked), null);
});
