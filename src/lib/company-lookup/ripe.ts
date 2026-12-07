// Client for the RIPE NCC's public APIs, which answer browser requests (CORS).
// RIPEstat gives the visitor's address and the network's AS; the RIPE database
// gives the organisation the network is assigned to.

const SOURCE_APP = "unvibe-homepage";
const STAT = "https://stat.ripe.net/data";
const DB_SEARCH = "https://rest.db.ripe.net/search.json";

// Answers for address space that the RIPE NCC does not manage. They name a
// registry, not the network's holder.
const NOT_IN_RIPE_REGION = new Set(["NON-RIPE-NCC-MANAGED-ADDRESS-BLOCK", "IANA-BLK"]);

type RipeAttribute = { name?: string; value?: string };
type RipeObject = { type?: string; attributes?: { attribute?: RipeAttribute[] } };

function ipv6Groups(ip: string): string[] {
    const [head, tail] = ip.split("::");
    const left = head ? head.split(":") : [];
    const right = tail ? tail.split(":") : [];
    const missing = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
    return [...left, ...missing, ...right].map((g) => parseInt(g || "0", 16).toString(16));
}

// The network an address belongs to: a /24 for IPv4 and a /48 for IPv6, so the
// RIPE database never sees the full address.
export function networkPrefix(ip: string): string {
    if (!ip.includes(":")) {
        const parts = ip.split(".");
        return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
    }
    return `${ipv6Groups(ip).slice(0, 3).join(":")}::`;
}

// The same network, written the way the RIPE database takes a range.
export function networkRange(ip: string): string {
    if (ip.includes(":")) return `${networkPrefix(ip)}/48`;
    const prefix = networkPrefix(ip);
    return `${prefix} - ${prefix.slice(0, -1)}255`;
}

function toNumber(ip: string): bigint {
    if (ip.includes(":")) {
        return ipv6Groups(ip).reduce((n, g) => (n << BigInt(16)) + BigInt(parseInt(g, 16)), BigInt(0));
    }
    return ip.split(".").reduce((n, octet) => (n << BigInt(8)) + BigInt(Number(octet)), BigInt(0));
}

// The first and last address of an inetnum ("a.b.c.d - e.f.g.h") or an
// inet6num ("prefix/length"), as numbers.
function bounds(range: string): [bigint, bigint] | null {
    try {
        if (range.includes("/")) {
            const [prefix, length] = range.split("/");
            const size = BigInt(1) << BigInt(128 - Number(length));
            const first = toNumber(prefix.trim());
            return [first, first + size - BigInt(1)];
        }
        const [first, last] = range.split("-").map((part) => part.trim());
        return [toNumber(first), toNumber(last)];
    } catch {
        return null;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

export function parseOwnIp(json: unknown): string | null {
    if (!isRecord(json) || !isRecord(json.data)) return null;
    const ip = json.data.ip;
    return typeof ip === "string" && ip ? ip : null;
}

export function parseAsHolder(json: unknown): { asn: number; holder: string } | null {
    if (!isRecord(json) || !isRecord(json.data) || !Array.isArray(json.data.asns)) return null;
    const first = json.data.asns[0];
    if (!isRecord(first) || typeof first.asn !== "number" || typeof first.holder !== "string") {
        return null;
    }
    return { asn: first.asn, holder: first.holder };
}

function attribute(object: RipeObject, name: string): string | null {
    const found = object.attributes?.attribute?.find((a) => a.name === name);
    return found?.value ?? null;
}

// The name of the most specific network that holds the address. The answer
// may hold several networks, because the query asks for the whole /24 or /48
// and the networks inside it; the address itself is only compared here.
export function parseRipeOrgName(json: unknown, ip: string): string | null {
    if (!isRecord(json) || !isRecord(json.objects) || !Array.isArray(json.objects.object)) {
        return null;
    }
    const objects = json.objects.object as RipeObject[];
    const isV6 = ip.includes(":");
    const address = toNumber(ip);
    let network: RipeObject | undefined;
    let smallest: bigint | undefined;
    for (const object of objects) {
        if (object.type !== (isV6 ? "inet6num" : "inetnum")) continue;
        const range = attribute(object, object.type);
        const span = range ? bounds(range) : null;
        if (!span || address < span[0] || address > span[1]) continue;
        const size = span[1] - span[0];
        if (smallest === undefined || size < smallest) {
            network = object;
            smallest = size;
        }
    }
    if (!network) return null;

    const netname = attribute(network, "netname");
    if (netname && NOT_IN_RIPE_REGION.has(netname)) return null;

    const orgHandle = attribute(network, "org");
    if (orgHandle) {
        const org = objects.find(
            (o) => o.type === "organisation" && attribute(o, "organisation") === orgHandle,
        );
        const orgName = org && attribute(org, "org-name");
        if (orgName) return orgName;
    }
    return attribute(network, "descr") ?? netname;
}

async function getJson(url: string, signal: AbortSignal, headers?: HeadersInit): Promise<unknown> {
    const response = await fetch(url, { signal, headers, credentials: "omit" });
    if (!response.ok) return null;
    return response.json();
}

export async function fetchOwnIp(signal: AbortSignal): Promise<string | null> {
    return parseOwnIp(await getJson(`${STAT}/whats-my-ip/data.json?sourceapp=${SOURCE_APP}`, signal));
}

export async function fetchAsHolder(
    ip: string,
    signal: AbortSignal,
): Promise<{ asn: number; holder: string } | null> {
    const url = `${STAT}/prefix-overview/data.json?resource=${encodeURIComponent(ip)}&sourceapp=${SOURCE_APP}`;
    return parseAsHolder(await getJson(url, signal));
}

// Asks for the visitor's /24 or /48 twice: once for the network that holds it,
// and once for the smaller networks inside it. Only the range leaves the browser.
export async function fetchRipeOrgName(ip: string, signal: AbortSignal): Promise<string | null> {
    const search = (moreSpecific: boolean) => {
        const params = new URLSearchParams([
            ["query-string", networkRange(ip)],
            ...(moreSpecific ? [["flags", "all-more"]] : []),
            ["flags", "no-personal"],
            ["type-filter", "inetnum"],
            ["type-filter", "inet6num"],
            ["sourceapp", SOURCE_APP],
        ]);
        return getJson(`${DB_SEARCH}?${params}`, signal, { Accept: "application/json" });
    };
    const answers = await Promise.all([search(false), search(true)]);
    const objects = answers.flatMap((answer) =>
        isRecord(answer) && isRecord(answer.objects) && Array.isArray(answer.objects.object)
            ? answer.objects.object
            : [],
    );
    return parseRipeOrgName({ objects: { object: objects } }, ip);
}
