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
        expect(parseRipeOrgName(ripeSearchRipeNcc)).toBe(
            "Reseaux IP Europeens Network Coordination Centre (RIPE NCC)",
        );
    });

    it("returns null for an IPv4 network outside the RIPE region", () => {
        expect(parseRipeOrgName(ripeSearchNonRipe)).toBeNull();
    });

    it("returns null for an IPv6 network outside the RIPE region", () => {
        expect(parseRipeOrgName(ripeSearchIanaV6)).toBeNull();
    });

    it("falls back to descr when the network has no organisation", () => {
        const json = {
            objects: {
                object: [
                    {
                        type: "inetnum",
                        attributes: {
                            attribute: [
                                { name: "netname", value: "EXAMPLE-NET" },
                                { name: "descr", value: "Example GmbH" },
                            ],
                        },
                    },
                ],
            },
        };
        expect(parseRipeOrgName(json)).toBe("Example GmbH");
    });

    it("returns null for an answer it does not know", () => {
        expect(parseRipeOrgName({ errormessages: {} })).toBeNull();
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
        await fetchRipeOrgName(networkPrefix("84.150.12.77"), signal);

        const urls = fetchMock.mock.calls.map((call) => String(call[0]));
        expect(urls).toHaveLength(3);
        for (const url of urls) expect(url).toContain("sourceapp=unvibe-homepage");
        const dbUrl = urls.find((u) => u.startsWith("https://rest.db.ripe.net/"));
        expect(dbUrl).toContain("query-string=84.150.12.0");
        expect(dbUrl).not.toContain("84.150.12.77");
    });

    it("returns null on an error answer", async () => {
        stubFetch(ownIp, false);
        expect(await fetchOwnIp(new AbortController().signal)).toBeNull();
    });

    it("reads the parsed answer", async () => {
        stubFetch(ripeSearchRipeNcc);
        expect(await fetchRipeOrgName("193.0.6.0", new AbortController().signal)).toContain(
            "RIPE NCC",
        );
    });
});
