import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAddress } from 'ethers';
import { looksLikeAddress, looksLikeName, nameBook, resolveRecipients } from '../scripts/ens.mjs';

const owner = '0xcAeEd8422fB5682C298B7F0971906d446fFd4e7a';
const other = '0x' + '4'.repeat(40);
const resolveName = async name => ({ 'decentagency.eth': owner.toLowerCase(), 'empty.eth': '0x' + '0'.repeat(40) })[name.toLowerCase()] ?? null;
const options = { resolveName, checksum: getAddress };

test('ENS names resolve to checksummed wallets next to plain addresses', async () => {
  const rows = await resolveRecipients(['DecentAgency.eth ', other, ''], options);
  assert.deepEqual(rows, [
    { input: 'DecentAgency.eth', address: owner, name: 'decentagency.eth' },
    { input: other, address: getAddress(other), name: null }
  ]);
});

test('every bad recipient is reported in one message and nothing is returned', async () => {
  await assert.rejects(
    resolveRecipients(['nobody.eth', 'empty.eth', 'not a wallet', '0x1234'], options),
    error => /^Fix these recipients:/.test(error.message)
      && /nobody\.eth has no wallet address set/.test(error.message)
      && /empty\.eth has no wallet address set/.test(error.message)
      && /not a wallet is not an address or ENS name/.test(error.message)
      && /0x1234 is not an address or ENS name/.test(error.message));
});

test('a failing lookup names the recipient instead of throwing the raw resolver error', async () => {
  const failing = { ...options, resolveName: async () => { throw Object.assign(new Error('boom'), { shortMessage: 'network down' }); } };
  await assert.rejects(resolveRecipients(['decentagency.eth'], failing), /Fix this recipient: decentagency\.eth could not be looked up \(network down\)/);
});

test('address and name detection', () => {
  assert.equal(looksLikeAddress(other), true);
  assert.equal(looksLikeName(other), false);
  assert.equal(looksLikeName('decentagency.eth'), true);
  assert.equal(looksLikeName('sub.decentagency.eth'), true);
  assert.equal(looksLikeName('decentagency'), false);
  assert.equal(looksLikeName('a b.eth'), false);
});

test('name book keys are lowercase addresses and skip unnamed rows', () => {
  assert.deepEqual(nameBook([{ address: owner, name: 'decentagency.eth' }, { address: other, name: null }]), { [owner.toLowerCase()]: 'decentagency.eth' });
});
