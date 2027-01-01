// Pure ENS helpers. The browser injects ethers' resolver; tests inject fakes.
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const NAME = /^[^\s.@/]+(?:\.[^\s.@/]+)+$/;
const ZERO = /^0x0{40}$/i;

export const looksLikeAddress = value => ADDRESS.test(String(value).trim());
export const looksLikeName = value => !looksLikeAddress(value) && NAME.test(String(value).trim());

async function pool(items, limit, work) {
    const out = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            out[index] = await work(items[index]);
        }
    }));
    return out;
}

// Returns [{ input, address, name }] in input order. name is the ENS name the address came from, or null.
// Every problem is collected so the creator can fix the whole list in one pass.
export async function resolveRecipients(values, { resolveName, checksum, concurrency = 4 }) {
    const inputs = values.map(value => String(value).trim()).filter(Boolean);
    const problems = [];
    const rows = await pool(inputs, concurrency, async input => {
        if (looksLikeAddress(input)) {
            try {
                return { input, address: checksum(input), name: null };
            } catch {
                problems.push(`${input} has a bad checksum`);
                return null;
            }
        }
        if (!looksLikeName(input)) {
            problems.push(`${input} is not an address or ENS name`);
            return null;
        }
        try {
            const address = await resolveName(input);
            if (!address || ZERO.test(address)) {
                problems.push(`${input} has no wallet address set`);
                return null;
            }
            return { input, address: checksum(address), name: input.toLowerCase() };
        } catch (error) {
            problems.push(`${input} could not be looked up (${error?.shortMessage || error?.message || "network error"})`);
            return null;
        }
    });
    if (problems.length) throw new Error(`Fix ${problems.length === 1 ? "this recipient" : "these recipients"}: ${problems.join("; ")}`);
    return rows;
}

// address -> name, remembered after a confirmed send so the "Dropped to" list can show names.
export const nameBook = rows => Object.fromEntries(rows.filter(row => row.name).map(row => [row.address.toLowerCase(), row.name]));
