import { DecentHead } from '../decent-head.js';
import { displayContractAddress } from './sendAirdrop.js';
import { SKIP_KEY, parentWalletAddress, pickAuthorizedProvider } from './auto-connect.mjs';
import { initTabs, setWallet } from './history-ui.js';

const skipAutoConnect = {
    get: () => { try { return sessionStorage.getItem(SKIP_KEY) === '1'; } catch { return false; } },
    set: on => { try { on ? sessionStorage.setItem(SKIP_KEY, '1') : sessionStorage.removeItem(SKIP_KEY); } catch { /* storage blocked */ } }
};

document.addEventListener('DOMContentLoaded', () => {
    const session = DecentHead.getWallet();
    const button = document.getElementById('connect-wallet');
    let generation = 0;
    let wasConnected = false;
    const update = async state => {
        const request = ++generation;
        document.getElementById('wallet-address-start').textContent = state.address?.slice(0, 6) || '';
        document.getElementById('wallet-address-end').textContent = state.address?.slice(-4) || '';
        button.classList.toggle('connected', state.connected);
        button.classList.toggle('disconnected', !state.connected);
        if (!state.connected) {
            // Any disconnect, including the header button, stops auto-connect until the next explicit connect.
            if (wasConnected) skipAutoConnect.set(true);
            wasConnected = false;
            setWallet({});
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
        wasConnected = true;
        skipAutoConnect.set(false);
        const chainId = Number(BigInt(state.chainId));
        document.getElementById('status').textContent = chainId === 8453
            ? 'Connected to Base. Review each amount and recipient before sending.'
            : 'Switch your wallet to Base to send an airdrop.';
        setWallet({ account: state.address, chainId, raw: session.rawProvider });
        try {
            await displayContractAddress(chainId);
            if (request !== generation) return;
            await Promise.all([window.updateNativeCurrency(), window.updateTokenDropdown()]);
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
    initTabs();
    void update(session.snapshot());

    // Reuse a wallet that already authorised this site (or the embedding Canopy page); never prompts.
    async function autoConnect() {
        if (skipAutoConnect.get() || session.snapshot().connected) return;
        if (!session.available().length) {
            await new Promise(resolve => {
                window.addEventListener('decenthead:providers', resolve, { once: true });
                setTimeout(resolve, 1200);
            });
        }
        const provider = await pickAuthorizedProvider(session.available(), { hint: parentWalletAddress(window) });
        if (provider && !session.snapshot().connected && !skipAutoConnect.get()) await session.connect(provider);
    }
    autoConnect().catch(error => console.warn('Auto-connect skipped:', error.message));
});
