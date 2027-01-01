import { detectChain } from "./helpers.js";
import { prepareAirdrop } from "./airdrop-plan.mjs";
import { NETWORKS, deployedNetwork } from "./networks.mjs";
import { nameBook, resolveRecipients } from "./ens.mjs";
import { rememberNames, resolveName } from "./ens-client.js";

const contractAddressDisplay = document.getElementById("contract-address-display");
const statusElement = document.getElementById("status");
const TOKEN_ABI = [
    "function decimals() view returns (uint8)",
    "function balanceOf(address) view returns (uint256)",
    "function allowance(address,address) view returns (uint256)",
    "function approve(address,uint256) returns (bool)"
];

export async function displayContractAddress() {
    const session = window.DecentHead?.getWallet();
    const raw = session ? session.rawProvider : window.ethereum;
    const chainId = raw ? await detectChain() : null;
    const network = NETWORKS[chainId];
    contractAddressDisplay.replaceChildren();
    if (!network?.address) {
        contractAddressDisplay.textContent = raw
            ? `${network?.name || "This network"}: no configured deployment. Decent airdrops run on Base only; switch your wallet to Base.`
            : "Connect an EVM wallet to inspect the network. No funds are sent by preparing a plan.";
        return;
    }
    const link = document.createElement("a");
    link.href = `${network.explorer}address/${network.address}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "contract-link";
    link.textContent = `${network.name}: ${network.address}`;
    contractAddressDisplay.append(link);
}

function showStatus(message) {
    statusElement.textContent = message;
}

async function prepare(provider) {
    const { chainId } = await provider.getNetwork();
    const network = NETWORKS[chainId];
    if (!network) throw new Error("Unsupported network.");
    const recipients = await resolveRecipients(
        Array.from(document.querySelectorAll(".wallet-input-container input")).map(input => input.value),
        { resolveName, checksum: ethers.utils.getAddress });
    const wallets = recipients.map(row => row.address);
    const tokens = [];
    for (const container of document.querySelectorAll(".token-input-container")) {
        const select = container.querySelector("select");
        const tokenAddress = select.value;
        const amount = container.querySelector("input").value.trim();
        if (!tokenAddress && !amount) continue;
        if (!tokenAddress) throw new Error("Select a token for every entered token amount.");
        const token = new ethers.Contract(ethers.utils.getAddress(tokenAddress), TOKEN_ABI, provider);
        const decimals = await token.decimals();
        tokens.push({ address: token.address, amount, decimals, symbol: select.selectedOptions[0].dataset.symbol });
    }
    const plan = prepareAirdrop({
        campaign: document.getElementById("campaign-name").value,
        wallets,
        nativeAmount: document.getElementById("native-coin-amount").value.trim(),
        tokens
    });
    const totals = plan.approvals.map(({ address, total }, i) =>
        `${ethers.utils.formatUnits(total, tokens[i].decimals)} ${tokens[i].symbol} total (${tokens[i].amount} each)\n${address}`);
    return { plan, chainId, network, totals, recipients };
}

const recipientLine = row => row.name ? `${row.name} → ${row.address}` : row.address;

// Remember names for the "Dropped to" list and tell the history panel to refresh. Never fails a confirmed send.
function announceSent(recipients, tx) {
    try {
        rememberNames(nameBook(recipients));
        window.dispatchEvent(new CustomEvent("decentairdrop:sent", { detail: { tx } }));
    } catch (error) {
        console.warn("Post-send bookkeeping skipped:", error);
    }
}

// Browser confirm() is suppressed in sandboxed embeds. Only the explicit send button can approve.
async function review(plan, totals, account, recipients) {
    const dialog = document.getElementById("airdrop-review");
    document.getElementById("review-plan").textContent = [
        `Campaign: ${plan.campaign}\nFrom: ${account}`,
        `${plan.wallets.length} recipients:\n${recipients.map(recipientLine).join("\n")}`,
        ...totals,
        `${ethers.utils.formatEther(plan.totalNative)} ETH total. Wallet approvals and gas are additional.`
    ].join("\n\n");
    dialog.returnValue = "";
    const closed = new Promise(resolve => dialog.addEventListener("close", resolve, { once: true }));
    dialog.showModal();
    await closed;
    return dialog.returnValue === "send";
}

document.addEventListener("DOMContentLoaded", () => {
    const sendButton = document.getElementById("send-airdrop");
    const prepareButton = document.getElementById("prepare-airdrop");
    let busy = false;
    async function run(send) {
        if (busy) return;
        busy = true;
        sendButton.disabled = prepareButton.disabled = true;
        let submittedHash = null;
        let approvalRequested = false;
        try {
            const session = window.DecentHead?.getWallet();
            const raw = session?.rawProvider || window.ethereum;
            if (!raw) throw new Error("An EVM wallet is required to inspect token decimals and the selected chain.");
            const provider = new ethers.providers.Web3Provider(raw, 'any');
            const { plan, chainId, network, totals, recipients } = await prepare(provider);
            if (!send) {
                const names = recipients.filter(row => row.name).map(row => `${row.name} → ${row.address}`);
                showStatus(`Prepared only - no approvals or transfers sent. ${network.name}; ${plan.wallets.length} recipients${names.length ? ` (${names.join(", ")})` : ""}; native total ${ethers.utils.formatEther(plan.totalNative)}. ${totals.join("; ")} ${network.address ? "Contract execution and gas are not yet simulated." : "No deployment exists on this network; sending is unavailable."}`);
                return;
            }
            deployedNetwork(chainId);
            if (await provider.getCode(network.address) === "0x") throw new Error("No contract bytecode at the configured address.");
            if (session) {
                if (!session.snapshot().connected) throw new Error("Connect using the header wallet button, then review and send again.");
            } else {
                await provider.send("eth_requestAccounts", []);
            }
            const signer = provider.getSigner();
            const account = await signer.getAddress();
            const assertWallet = async () => {
                if (session && (!session.snapshot().connected || session.rawProvider !== raw)) throw new Error("Wallet session disconnected; review again.");
                const currentChain = Number(BigInt(await raw.request({ method: "eth_chainId" })));
                const accounts = await raw.request({ method: "eth_accounts" });
                if (currentChain !== chainId || accounts[0]?.toLowerCase() !== account.toLowerCase()) {
                    throw new Error("Wallet account or network changed. Review and prepare the airdrop again.");
                }
            };
            await assertWallet();
            if ((await provider.getBalance(account)).lt(plan.totalNative)) throw new Error("Insufficient native balance; gas is additional.");
            for (const item of plan.approvals) {
                const token = new ethers.Contract(item.address, TOKEN_ABI, provider);
                if ((await token.balanceOf(account)).lt(item.total)) throw new Error(`Insufficient token balance: ${item.address}`);
            }
            const response = await fetch(new URL("../data/Airdrop.json", import.meta.url));
            if (!response.ok) throw new Error(`Could not load airdrop ABI (${response.status}).`);
            const contract = new ethers.Contract(network.address, await response.json(), signer);
            if (!await review(plan, totals, account, recipients)) {
                showStatus("Cancelled before approvals or transfers.");
                return;
            }
            for (const item of plan.approvals) {
                await assertWallet();
                const token = new ethers.Contract(item.address, TOKEN_ABI, signer);
                if ((await token.allowance(account, network.address)).lt(item.total)) {
                    showStatus(`Awaiting token approval for ${item.address}. An approval is not an airdrop.`);
                    approvalRequested = true;
                    if (!(await token.allowance(account, network.address)).isZero()) {
                        await assertWallet();
                        await (await token.approve(network.address, 0)).wait();
                        await assertWallet();
                    }
                    await assertWallet();
                    await (await token.approve(network.address, item.total)).wait();
                }
            }
            await assertWallet();
            const args = [plan.wallets, plan.tokenAddresses, plan.tokenAmounts, plan.nativeAmount, plan.campaign, { value: plan.totalNative }];
            await contract.callStatic.sendAirdrop(...args);
            await contract.estimateGas.sendAirdrop(...args);
            await assertWallet();
            const tx = await contract.sendAirdrop(...args);
            submittedHash = tx.hash;
            showStatus(`Transaction submitted (not confirmed): ${network.explorer}tx/${tx.hash}`);
            const receipt = await tx.wait();
            if (receipt.status !== 1) throw new Error("Transaction reverted.");
            showStatus(`Airdrop confirmed: ${network.explorer}tx/${receipt.transactionHash}`);
            announceSent(recipients, receipt.transactionHash);
        } catch (error) {
            console.error("Airdrop preparation or sending failed:", error);
            showStatus(`${submittedHash ? `Transaction ${submittedHash} was submitted; check its receipt before retrying. ` : ""}Airdrop not confirmed: ${error.message}.${approvalRequested ? " Earlier token approvals, if any, may remain; review wallet allowances." : submittedHash ? "" : " Nothing was approved or sent."}`);
        } finally {
            busy = false;
            sendButton.disabled = prepareButton.disabled = false;
        }
    }
    prepareButton.addEventListener("click", () => run(false));
    sendButton.addEventListener("click", () => run(true));
    displayContractAddress();
});
