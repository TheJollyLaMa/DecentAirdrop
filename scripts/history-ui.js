import { agencyTotals, airdropsFrom, groupAirdrops, isAgencyWallet, mapPool, recipientBook } from "./airdrop-history.mjs";
import { agencyAddresses, blockTime, loadHistory, tokenInfo } from "./history-client.js";
import { lookupName, rememberedNames } from "./ens-client.js";
import { NETWORKS } from "./networks.mjs";

const BASE = 8453;
const PAGE = 25;
const EXPLORER = NETWORKS[BASE].explorer;
const BREATHE = "./vendor/decent-head/2.0.0/img/Ens_Eth_Breathe-still.png";
const $ = id => document.getElementById(id);
let generation = 0;
let wallet = { account: null, chainId: null, raw: null };
let loadedOnce = false;

function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(child => child !== null && child !== undefined));
    return node;
}

const formatDate = ms => new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const trimZeros = text => text.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
const units = (value, decimals) => trimZeros(ethers.utils.formatUnits(value, decimals));
const link = (href, text, title) => el("a", { href, target: "_blank", rel: "noopener noreferrer", className: "neon-link", title: title || "" }, text);

const checksum = address => ethers.utils.getAddress(address);

// A name when one is known, otherwise first 6, four breathing ENS icons, last 4.
function who(raw, name) {
    const address = checksum(raw);
    const anchor = link(`${EXPLORER}address/${address}`, name || "", address);
    if (name) return anchor;
    anchor.classList.add("who-address");
    const icons = Array.from({ length: 4 }, () => el("img", { src: BREATHE, alt: "", className: "breathe", loading: "lazy" }));
    anchor.append(address.slice(0, 6), el("span", { className: "breathe-row" }, ...icons), address.slice(-4));
    return anchor;
}

function setNote(text, state = "") {
    const note = $("history-note");
    note.textContent = text;
    note.dataset.state = state;
}

function clearHistory(message) {
    $("history-list").replaceChildren();
    $("rail-list").replaceChildren();
    $("rail-actions").replaceChildren();
    $("agency-section").hidden = true;
    $("rail-note").textContent = message;
    setNote(message);
}

function fillToken(node, item) {
    tokenInfo(item.token).then(info => {
        node.textContent = info
            ? `${units(item.total, info.decimals)} ${info.symbol}`
            : `${item.total} units of ${item.token.slice(0, 6)}…${item.token.slice(-4)}`;
    });
}

function dropCard(drop, { sender = false } = {}) {
    const time = el("time", { className: "drop-time", textContent: `block ${drop.block.toLocaleString("en-US")}` });
    blockTime(drop.block).then(ms => { if (ms) { time.textContent = formatDate(ms); time.dateTime = new Date(ms).toISOString(); } });
    const facts = el("p", { className: "drop-facts" }, el("span", { textContent: `🎯 ${drop.recipients.length} wallet${drop.recipients.length === 1 ? "" : "s"}` }));
    if (drop.native) facts.append(el("span", { textContent: `Ξ ${trimZeros(ethers.utils.formatEther(drop.native.total))} ETH` }));
    for (const item of drop.tokens) {
        const chip = el("span", { textContent: "🪙 …" });
        facts.append(chip);
        fillToken(chip, item);
    }
    const reuse = el("button", { type: "button", className: "small-button", textContent: "↻ Use these wallets" });
    reuse.addEventListener("click", () => {
        const added = window.decentAirdrop?.addRecipients(drop.recipients.map(checksum)) ?? 0;
        selectTab("send");
        $("status").textContent = added ? `Added ${added} wallet${added === 1 ? "" : "s"} from “${drop.campaign || "a past airdrop"}”.` : "Those wallets are already in your list.";
    });
    const foot = el("footer", {}, link(`${EXPLORER}tx/${drop.tx}`, "🔗 BaseScan"), reuse);
    const head = el("header", {}, el("strong", { textContent: drop.campaign || "Untitled airdrop" }), time);
    const card = el("article", { className: "drop-card" }, head, facts);
    if (sender) {
        const line = el("p", { className: "drop-sender" }, "From ", who(drop.sender));
        lookupName(drop.sender).then(name => { if (name) line.replaceChildren("From ", who(drop.sender, name)); });
        card.append(line);
    }
    card.append(foot);
    return card;
}

function renderPaged(container, drops, options) {
    container.replaceChildren();
    let shown = 0;
    const more = el("button", { type: "button", className: "small-button", textContent: "Show more" });
    const showNext = () => {
        for (const drop of drops.slice(shown, shown + PAGE)) container.insertBefore(dropCard(drop, options), more);
        shown = Math.min(drops.length, shown + PAGE);
        more.hidden = shown >= drops.length;
    };
    container.append(more);
    more.addEventListener("click", showNext);
    showNext();
}

function renderRail(mine) {
    const book = recipientBook(mine).slice(0, 60);
    const list = $("rail-list");
    const actions = $("rail-actions");
    list.replaceChildren();
    actions.replaceChildren();
    if (!book.length) {
        $("rail-note").textContent = "Wallets and ENS names you airdrop to will be listed here.";
        return;
    }
    $("rail-note").textContent = `${book.length} wallet${book.length === 1 ? "" : "s"} you have dropped to, newest first.`;
    const all = el("button", { type: "button", className: "small-button", textContent: `＋ Add all ${book.length}` });
    all.addEventListener("click", () => {
        const added = window.decentAirdrop?.addRecipients(book.map(row => checksum(row.address))) ?? 0;
        $("status").textContent = `Added ${added} wallet${added === 1 ? "" : "s"} to this airdrop.`;
        selectTab("send");
    });
    actions.append(all);
    const remembered = rememberedNames();
    const rows = book.map(row => {
        const holder = el("span", { className: "rail-who" }, who(row.address));
        const add = el("button", { type: "button", className: "rail-add", textContent: "＋", title: "Add to this airdrop" });
        add.setAttribute("aria-label", `Add ${row.address} to this airdrop`);
        add.addEventListener("click", () => window.decentAirdrop?.addRecipients([checksum(row.address)]));
        const meta = el("small", { textContent: `${row.drops} drop${row.drops === 1 ? "" : "s"}` });
        blockTime(row.last.block).then(ms => { if (ms) meta.textContent = `${row.drops} drop${row.drops === 1 ? "" : "s"} · last ${formatDate(ms)}`; });
        const item = el("li", { className: "rail-item" }, add, el("div", {}, holder, meta));
        if (remembered[row.address]) holder.replaceChildren(who(row.address, remembered[row.address]));
        list.append(item);
        return { row, holder };
    });
    void mapPool(rows.filter(({ row }) => !remembered[row.address]), 4, async ({ row, holder }) => {
        const name = await lookupName(row.address);
        if (name) holder.replaceChildren(who(row.address, name));
    });
}

async function renderAgency(all) {
    const section = $("agency-section");
    section.hidden = false;
    const totals = agencyTotals(all);
    const strip = $("agency-totals");
    strip.replaceChildren(
        el("span", { textContent: `☂ ${totals.airdrops} airdrop${totals.airdrops === 1 ? "" : "s"}` }),
        el("span", { textContent: `👤 ${totals.senders} sender${totals.senders === 1 ? "" : "s"}` }),
        el("span", { textContent: `🎯 ${totals.recipients} wallet${totals.recipients === 1 ? "" : "s"}` }),
        el("span", { textContent: `Ξ ${trimZeros(ethers.utils.formatEther(totals.native))} ETH` }));
    for (const item of totals.tokens) {
        const chip = el("span", { textContent: "🪙 …" });
        strip.append(chip);
        fillToken(chip, item);
    }
    if (all.length) renderPaged($("agency-list"), all, { sender: true });
    else $("agency-list").replaceChildren(el("p", { className: "empty", textContent: "No airdrops have been sent from this contract yet." }));
}

export function selectTab(name) {
    for (const tab of document.querySelectorAll("[role=tab]")) {
        const active = tab.dataset.tab === name;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        $(tab.getAttribute("aria-controls")).hidden = !active;
    }
}

async function refresh() {
    const request = ++generation;
    const { account, chainId, raw } = wallet;
    if (!account) return clearHistory("Connect your wallet to see your airdrop history.");
    if (chainId !== BASE) return clearHistory("Switch your wallet to Base to see airdrop history.");
    setNote("Reading Base…", "busy");
    let walletProvider = null;
    try { walletProvider = new ethers.providers.Web3Provider(raw, "any"); } catch { /* public RPCs only */ }
    try {
        const [result, agency] = await Promise.all([
            loadHistory({ walletProvider, onProgress: (done, total) => { if (request === generation) setNote(`Scanning the latest blocks… ${done}/${total}`, "busy"); } }),
            agencyAddresses(walletProvider).catch(() => ({}))
        ]);
        if (request !== generation) return;
        const all = groupAirdrops(result.events);
        const mine = airdropsFrom(all, account);
        setNote(result.notice || `Checked Base through block ${result.throughBlock.toLocaleString("en-US")}.`, result.notice ? "bad" : "ok");
        if (mine.length) renderPaged($("history-list"), mine, {});
        else $("history-list").replaceChildren(el("p", { className: "empty", textContent: "No airdrops from this wallet yet. Your first one will appear here." }));
        renderRail(mine);
        if (isAgencyWallet(account, agency)) await renderAgency(all);
        else $("agency-section").hidden = true;
    } catch (error) {
        if (request === generation) setNote(`Airdrop history unavailable: ${error.message}`, "bad");
    }
}

export function setWallet(next) {
    const updated = { account: next.account || null, chainId: next.chainId ?? null, raw: next.raw || null };
    const unchanged = updated.account === wallet.account && updated.chainId === wallet.chainId && updated.raw === wallet.raw;
    wallet = updated;
    if (!unchanged || !loadedOnce) { loadedOnce = true; void refresh(); }
}

export function initTabs() {
    for (const tab of document.querySelectorAll("[role=tab]")) tab.addEventListener("click", () => selectTab(tab.dataset.tab));
    $("history-refresh").addEventListener("click", () => void refresh());
    window.addEventListener("decentairdrop:sent", () => setTimeout(() => void refresh(), 2500));
}
