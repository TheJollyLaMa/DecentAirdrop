// Silent auto-connect: only a wallet that already authorised this origin is used, so nothing pops up.
export const SKIP_KEY = "decentairdrop.no-autoconnect";

const withTimeout = (promise, ms) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
]);

// hint is the address the embedding Canopy page is connected with. With a hint only that wallet qualifies,
// so the airdrop never silently picks a different account than the one the creator is using.
export async function pickAuthorizedProvider(entries, { hint = null, timeoutMs = 1500 } = {}) {
    for (const { provider } of entries) {
        try {
            const account = (await withTimeout(provider.request({ method: "eth_accounts" }), timeoutMs))?.[0];
            if (account && (!hint || account.toLowerCase() === hint.toLowerCase())) return provider;
        } catch { /* locked or unresponsive wallet: try the next one */ }
    }
    return null;
}

export function parentWalletAddress(win) {
    try {
        return win.parent && win.parent !== win ? win.parent.decentCanopyWallet?.address || null : null;
    } catch {
        return null; // cross-origin parent
    }
}
