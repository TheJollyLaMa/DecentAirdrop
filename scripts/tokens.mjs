export const BASE_TOKENS = Object.freeze([
    { address: "0xD3244Ac3552e983bdf2b9DD5c0FE51410447b778", symbol: "Ommm", icon: "./assets/Ommm.png", decimals: 18 },
    { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", symbol: "USDC", icon: "./assets/Eth.gif", decimals: 6 }
]);

export const knownToken = address => BASE_TOKENS.find(token => token.address.toLowerCase() === String(address).toLowerCase()) || null;
