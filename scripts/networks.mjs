export const NETWORKS = Object.freeze({
    1: { name: "Ethereum", address: null, explorer: "https://etherscan.io/", icon: "./assets/Ethereum.png" },
    // Retired legacy deployments (history only, never used for sending):
    // Optimism 0x48Fa7CC60950783820c22392c6F9127cd4eA30f9, Polygon 0x64717B442c6ff1F2f71da09e11ABa7946EE4C5FD,
    // MintMe 0x5436865bF0aC7470d16C14f6B6E6e0F59333A5c9.
    10: { name: "Optimism (retired)", address: null, explorer: "https://optimistic.etherscan.io/", icon: "./assets/Optimism.png" },
    137: { name: "Polygon (retired)", address: null, explorer: "https://polygonscan.com/", icon: "./assets/Polygon.png" },
    8453: { name: "Base", address: "0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961", explorer: "https://basescan.org/", icon: "./assets/Eth.gif" },
    24734: { name: "MintMe (retired)", address: null, explorer: "https://www.mintme.com/explorer/", icon: "./assets/MintMe.png" }
});

export function deployedNetwork(chainId) {
    const network = NETWORKS[chainId];
    if (!network?.address) {
        throw new Error(`${network?.name || "This network"} has no configured airdrop deployment. Decent airdrops run on Base only; switch your wallet to Base.`);
    }
    return network;
}
