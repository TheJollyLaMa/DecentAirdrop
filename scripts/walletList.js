import { updateTally } from "./tokenList.js";
import { looksLikeAddress, looksLikeName } from "./ens.mjs";
import { rememberedNames, resolveName } from "./ens-client.js";

const short = address => `${address.slice(0, 6)}…${address.slice(-4)}`;

document.addEventListener("DOMContentLoaded", () => {
    const addWalletButton = document.getElementById("add-wallet");
    const walletsContainer = document.getElementById("wallets-container");
    const timers = new WeakMap();

    function noteFor(container) {
        let note = container.querySelector(".resolve-note");
        if (!note) {
            note = document.createElement("span");
            note.className = "resolve-note";
            note.setAttribute("aria-live", "polite");
            container.append(note);
        }
        return note;
    }

    function setNote(container, state, text) {
        const note = noteFor(container);
        note.dataset.state = state;
        note.textContent = text;
    }

    // Names resolve on Ethereum mainnet as you type; the send step resolves them again before anything is signed.
    function checkRecipient(input) {
        const container = input.closest(".wallet-input-container");
        clearTimeout(timers.get(input));
        const value = input.value.trim();
        if (looksLikeAddress(value)) {
            const name = rememberedNames()[value.toLowerCase()];
            setNote(container, name ? "ok" : "", name ? `✓ ${name}` : "");
            return;
        }
        if (!looksLikeName(value)) {
            const typing = /^0x[0-9a-f]{0,39}$/i.test(value) || /^[^\s.]+\.?$/.test(value);
            setNote(container, value && !typing ? "bad" : "", value && !typing ? "Enter a 0x wallet or an ENS name like name.eth" : "");
            return;
        }
        setNote(container, "busy", "Looking up…");
        timers.set(input, setTimeout(async () => {
            try {
                const address = await resolveName(value);
                if (input.value.trim() !== value) return;
                setNote(container, address ? "ok" : "bad", address ? `✓ ${short(address)}` : "No wallet address set for this name");
            } catch {
                if (input.value.trim() === value) setNote(container, "bad", "Could not look this name up. Check your connection.");
            }
        }, 450));
    }

    const addWalletInput = (value = "") => {
        const walletDiv = document.createElement("div");
        walletDiv.classList.add("wallet-input-container");

        const walletInput = document.createElement("input");
        walletInput.type = "text";
        walletInput.placeholder = "0x wallet or ENS name";
        walletInput.setAttribute("aria-label", "Recipient wallet or ENS name");
        walletInput.autocomplete = "off";
        walletInput.spellcheck = false;
        walletInput.value = value;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "🗑️";
        deleteButton.setAttribute("aria-label", "Remove wallet");
        deleteButton.classList.add("delete-button");
        deleteButton.type = "button";

        walletDiv.append(walletInput, deleteButton);
        walletsContainer.appendChild(walletDiv);
        updateTally();
        return walletInput;
    };

    // Used by the "Dropped to" list and past-airdrop cards. Fills empty rows first and skips wallets already listed.
    function addRecipients(values) {
        const present = new Set(Array.from(walletsContainer.querySelectorAll("input")).map(input => input.value.trim().toLowerCase()));
        let added = 0;
        for (const value of values) {
            const key = String(value).trim().toLowerCase();
            if (!key || present.has(key)) continue;
            const input = Array.from(walletsContainer.querySelectorAll("input")).find(item => !item.value.trim()) || addWalletInput();
            input.value = value;
            present.add(key);
            checkRecipient(input);
            added++;
        }
        updateTally();
        return added;
    }

    walletsContainer.addEventListener("input", event => {
        if (event.target.matches("input")) checkRecipient(event.target);
    });
    walletsContainer.addEventListener("click", event => {
        const button = event.target.closest(".delete-button");
        if (!button) return;
        button.closest(".wallet-input-container").remove();
        updateTally();
    });
    addWalletButton.addEventListener("click", () => addWalletInput());

    window.decentAirdrop = { ...window.decentAirdrop, addRecipients };
});
