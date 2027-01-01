import { DecentHead } from '../decent-head.js';
import { displayAirdropTimeline } from './airdropEvents.js';
import { displayContractAddress } from './sendAirdrop.js';

document.addEventListener('DOMContentLoaded', () => {
    const session = DecentHead.getWallet();
    const button = document.getElementById('connect-wallet');
    let generation = 0;
    const update = async state => {
        const request = ++generation;
        document.getElementById('wallet-address-start').textContent = state.address?.slice(0, 6) || '';
        document.getElementById('wallet-address-end').textContent = state.address?.slice(-4) || '';
        button.classList.toggle('connected', state.connected);
        button.classList.toggle('disconnected', !state.connected);
        if (!state.connected) {
            document.getElementById('airdrop-events').replaceChildren();
            document.getElementById('contract-address-display').textContent = 'Disconnected. Connect explicitly to inspect a deployment.';
            for (const select of document.querySelectorAll('.token-input-container select')) {
                select.innerHTML = "<option value=''>Connect wallet</option>";
                select.closest('.token-input-container').querySelector('.token-icon').src = './assets/Eth.gif';
            }
            document.getElementById('tally-list').replaceChildren();
            document.getElementById('tally-total-native').textContent = '';
            document.getElementById('status').textContent = 'Disconnected. Connect and review recipients before sending.';
            return;
        }
        const chainId = Number(BigInt(state.chainId));
        document.getElementById('status').textContent = chainId === 8453
            ? 'Connected to Base. Review each amount and recipient before sending.'
            : 'Switch your wallet to Base to send an airdrop.';
        try {
            await displayContractAddress(chainId);
            if (request !== generation) return;
            if (chainId !== 8453) document.getElementById('airdrop-events').replaceChildren();
            await Promise.all([window.updateNativeCurrency(), window.updateTokenDropdown(), chainId === 8453 && displayAirdropTimeline()]);
        } catch (error) {
            if (request === generation) document.getElementById('status').textContent = `Network refresh unavailable: ${error.message}`;
        }
    };
    DecentHead.on('wallet', state => { void update(state); });
    button.addEventListener('click', async () => {
        try {
            if (session.snapshot().connected) session.forget();
            else await session.connect();
        } catch (error) {
            document.getElementById('status').textContent = `Wallet connection failed: ${error.message}`;
        }
    });
    void update(session.snapshot());
});
