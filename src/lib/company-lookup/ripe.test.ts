import { afterEach, describe, expect, it, vi } from "vitest";
import ownIp from "./fixtures/whats-my-ip.json";
import prefixOverview from "./fixtures/prefix-overview.json";
import ripeSearchRipeNcc from "./fixtures/ripe-search-ripe-ncc.json";
import ripeSearchNonRipe from "./fixtures/ripe-search-non-ripe.json";
import ripeSearchIanaV6 from "./fixtures/ripe-search-iana-v6.json";
import {
    fetchAsHolder,
    fetchOwnIp,
    fetchRipeOrgName,
    networkPrefix,
    networkRange,
    parseAsHolder,
    parseOwnIp,
    parseRipeOrgName,
} from "./ripe";

describe("networkPrefix", () => {
    it("cuts an IPv4 address to its /24", () => {
        expect(networkPrefix("84.150.12.77")).toBe("84.150.12.0");
    });

    it("cuts a compressed IPv6 address to its /48", () => {
        expect(networkPrefix("2a02:810d:4b3f:a100::1")).toBe("2a02:810d:4b3f::");
    });

    it("fills groups that the compression left out", () => {
        expect(networkPrefix("2001:db8::1")).toBe("2001:db8:0::");
    });

    it("writes an IPv4 /24 as the range the RIPE database expects", () => {
        expect(networkRange("84.150.12.77")).toBe("84.150.12.0 - 84.150.12.255");
    });

    it("writes an IPv6 /48 in CIDR notation", () => {
        expect(networkRange("2a02:810d:4b3f:a100::1")).toBe("2a02:810d:4b3f::/48");
    });

    it("cuts a full IPv6 address to its /48", () => {
        expect(networkPrefix("2001:a61:b78:fa01:a078:dc86:47c3:a19e")).toBe("2001:a61:b78::");
    });
});

describe("parsers", () => {
    it("reads the visitor's address", () => {
        expect(parseOwnIp(ownIp)).toBe("2001:db8::1");
    });

    it("returns null when the address is missing", () => {
        expect(parseOwnIp({ data: {} })).toBeNull();
    });

    it("reads the AS number and holder", () => {
        expect(parseAsHolder(prefixOverview)).toEqual({
            asn: 3333,
            holder: expect.stringContaining("RIPE NCC"),
        });
    });

    it("returns null when the network has no AS", () => {
        expect(parseAsHolder({ data: { asns: [] } })).toBeNull();
    });

    it("reads the organisation name of the network", () => {
        expect(parseRipeOrgName(ripeSearchRipeNcc, "193.0.6.139")).toBe(
            "Reseaux IP Europeens Network Coordination Centre (RIPE NCC)",
        );
    });

    it("returns null for an IPv4 network outside the RIPE region", () => {
        expect(parseRipeOrgName(ripeSearchNonRipe, "8.8.8.8")).toBeNull();
    });

    it("returns null for an IPv6 network outside the RIPE region", () => {
        expect(parseRipeOrgName(ripeSearchIanaV6, "2001:4860:4860::8888")).toBeNull();
    });

    it("falls back to descr when the network has no organisation", () => {
        const json = {
            objects: {
                object: [
                    {
                        type: "inetnum",
                        attributes: {
                            attribute: [
                                { name: "inetnum", value: "198.51.100.0 - 198.51.100.255" },
                                { name: "netname", value: "EXAMPLE-NET" },
                                { name: "descr", value: "Example GmbH" },
                            ],
                        },
                    },
                ],
            },
        };
        expect(parseRipeOrgName(json, "198.51.100.7")).toBe("Example GmbH");
    });

    it("returns null for an answer it does not know", () => {
        expect(parseRipeOrgName({ errormessages: {} }, "198.51.100.7")).toBeNull();
    });

    const network = (type: string, range: string, netname: string, org?: string) => ({
        type,
        attributes: {
            attribute: [
                { name: type, value: range },
                { name: "netname", value: netname },
                ...(org ? [{ name: "org", value: org }] : []),
            ],
        },
    });
    const organisation = (handle: string, name: string) => ({
        type: "organisation",
        attributes: {
            attribute: [
                { name: "organisation", value: handle },
                { name: "org-name", value: name },
            ],
        },
    });

    it("picks the assignment that holds the address, among several in one /24", () => {
        const json = {
            objects: {
                object: [
                    network("inetnum", "198.51.0.0 - 198.51.255.255", "PROVIDER-NET", "ORG-P1"),
                    organisation("ORG-P1", "Provider AG"),
                    network("inetnum", "198.51.100.0 - 198.51.100.31", "NET-A", "ORG-A1"),
                    organisation("ORG-A1", "Alpha GmbH"),
                    network("inetnum", "198.51.100.32 - 198.51.100.39", "NET-B", "ORG-B1"),
                    organisation("ORG-B1", "Beta GmbH"),
                ],
            },
        };
        expect(parseRipeOrgName(json, "198.51.100.35")).toBe("Beta GmbH");
        expect(parseRipeOrgName(json, "198.51.100.3")).toBe("Alpha GmbH");
        expect(parseRipeOrgName(json, "198.51.100.200")).toBe("Provider AG");
    });

    it("picks the IPv6 assignment that holds the address", () => {
        const json = {
            objects: {
                object: [
                    network("inet6num", "2001:db8::/32", "PROVIDER-V6", "ORG-P1"),
                    organisation("ORG-P1", "Provider AG"),
                    network("inet6num", "2001:db8:4b3f:a100::/56", "NET-C", "ORG-C1"),
                    organisation("ORG-C1", "Gamma SE"),
                ],
            },
        };
        expect(parseRipeOrgName(json, "2001:db8:4b3f:a1ff::1")).toBe("Gamma SE");
        expect(parseRipeOrgName(json, "2001:db8:4b3f:a200::1")).toBe("Provider AG");
    });

    it("returns null when no network holds the address", () => {
        expect(parseRipeOrgName(ripeSearchRipeNcc, "198.51.100.7")).toBeNull();
    });
});

describe("fetch functions", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function stubFetch(body: unknown, ok = true) {
        const fetchMock = vi.fn(async () => ({ ok, json: async () => body }));
        vi.stubGlobal("fetch", fetchMock);
        return fetchMock;
    }

    it("names the app and sends only the network prefix to the RIPE database", async () => {
        const fetchMock = stubFetch({});
        const signal = new AbortController().signal;
        await fetchOwnIp(signal);
        await fetchAsHolder("84.150.12.77", signal);
        await fetchRipeOrgName("84.150.12.77", signal);

        const urls = fetchMock.mock.calls.map((call) => decodeURIComponent(String(call[0])));
        expect(urls).toHaveLength(4);
        for (const url of urls) expect(url).toContain("sourceapp=unvibe-homepage");
        const dbUrls = urls.filter((u) => u.startsWith("https://rest.db.ripe.net/"));
        expect(dbUrls).toHaveLength(2);
        for (const url of dbUrls) {
            expect(url.replaceAll("+", " ")).toContain("query-string=84.150.12.0 - 84.150.12.255");
            expect(url).not.toContain("84.150.12.77");
        }
        expect(dbUrls.some((u) => u.includes("flags=all-more"))).toBe(true);
    });

    it("returns null on an error answer", async () => {
        stubFetch(ownIp, false);
        expect(await fetchOwnIp(new AbortController().signal)).toBeNull();
    });

    it("reads the parsed answer", async () => {
        stubFetch(ripeSearchRipeNcc);
        expect(await fetchRipeOrgName("193.0.6.139", new AbortController().signal)).toContain(
            "RIPE NCC",
        );
    });
});
