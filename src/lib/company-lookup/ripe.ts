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

// The network an address belongs to: a /24 for IPv4 and a /48 for IPv6, so the
// RIPE database never sees the full address.
export function networkPrefix(ip: string): string {
    if (!ip.includes(":")) {
        const parts = ip.split(".");
        return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
    }
    const [head, tail] = ip.split("::");
    const left = head ? head.split(":") : [];
    const right = tail ? tail.split(":") : [];
    const missing = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
    const groups = [...left, ...missing, ...right];
    const first = groups.slice(0, 3).map((g) => parseInt(g || "0", 16).toString(16));
    return `${first.join(":")}::`;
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

export function parseRipeOrgName(json: unknown): string | null {
    if (!isRecord(json) || !isRecord(json.objects) || !Array.isArray(json.objects.object)) {
        return null;
    }
    const objects = json.objects.object as RipeObject[];
    const network = objects.find((o) => o.type === "inetnum" || o.type === "inet6num");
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

export async function fetchRipeOrgName(prefix: string, signal: AbortSignal): Promise<string | null> {
    const params = new URLSearchParams([
        ["query-string", prefix],
        ["flags", "no-personal"],
        ["type-filter", "inetnum"],
        ["type-filter", "inet6num"],
        ["sourceapp", SOURCE_APP],
    ]);
    const json = await getJson(`${DB_SEARCH}?${params}`, signal, { Accept: "application/json" });
    return parseRipeOrgName(json);
}
