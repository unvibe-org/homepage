import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAsHolder, fetchOwnIp, fetchRipeOrgName } from "./ripe";
import { lookupCompany, runCompanyLookup } from "./index";

vi.mock("./ripe", async (importOriginal) => {
    const actual = await importOriginal<typeof import("./ripe")>();
    return {
        ...actual,
        fetchOwnIp: vi.fn(),
        fetchAsHolder: vi.fn(),
        fetchRipeOrgName: vi.fn(),
    };
});

const ownIp = vi.mocked(fetchOwnIp);
const asHolder = vi.mocked(fetchAsHolder);
const ripeOrgName = vi.mocked(fetchRipeOrgName);

function fakePosthog() {
    return { register: vi.fn(), capture: vi.fn() };
}

beforeEach(() => {
    ownIp.mockResolvedValue("84.150.12.77");
    asHolder.mockResolvedValue({ asn: 3320, holder: "DTAG Internet service provider operations" });
    ripeOrgName.mockResolvedValue("TWAICE Technologies GmbH");
});

afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
});

describe("runCompanyLookup", () => {
    it("does nothing outside a production build", async () => {
        await runCompanyLookup({ enabled: false, posthog: fakePosthog(), gpc: undefined });
        expect(ownIp).not.toHaveBeenCalled();
    });

    it("does nothing when the browser sends Global Privacy Control", async () => {
        await runCompanyLookup({ enabled: true, posthog: fakePosthog(), gpc: true });
        expect(ownIp).not.toHaveBeenCalled();
    });

    it("does nothing without PostHog", async () => {
        await runCompanyLookup({ enabled: true, posthog: undefined, gpc: undefined });
        expect(ownIp).not.toHaveBeenCalled();
    });

    it("registers a found company and captures one event", async () => {
        const posthog = fakePosthog();
        await runCompanyLookup({ enabled: true, posthog, gpc: false });
        expect(posthog.register).toHaveBeenCalledTimes(1);
        expect(posthog.register).toHaveBeenCalledWith({
            company_name: "TWAICE Technologies GmbH",
            company_source: "ripe",
        });
        expect(posthog.capture).toHaveBeenCalledTimes(1);
        expect(posthog.capture).toHaveBeenCalledWith("company_identified");
    });

    it("never sends the address to PostHog", async () => {
        const posthog = fakePosthog();
        await runCompanyLookup({ enabled: true, posthog, gpc: false });
        const sent = JSON.stringify([posthog.register.mock.calls, posthog.capture.mock.calls]);
        expect(sent).not.toContain("84.150");
    });

    it("sends nothing for a provider", async () => {
        ripeOrgName.mockResolvedValue("Deutsche Telekom AG");
        const posthog = fakePosthog();
        await runCompanyLookup({ enabled: true, posthog, gpc: false });
        expect(posthog.register).not.toHaveBeenCalled();
        expect(posthog.capture).not.toHaveBeenCalled();
    });

    it("stays quiet when the request is blocked", async () => {
        ownIp.mockRejectedValue(new TypeError("Failed to fetch"));
        const posthog = fakePosthog();
        await expect(runCompanyLookup({ enabled: true, posthog, gpc: false })).resolves.toBeUndefined();
        expect(posthog.register).not.toHaveBeenCalled();
        expect(posthog.capture).not.toHaveBeenCalled();
    });

    it("stays quiet when PostHog throws", async () => {
        const posthog = fakePosthog();
        posthog.register.mockImplementation(() => {
            throw new Error("broken");
        });
        await expect(runCompanyLookup({ enabled: true, posthog, gpc: false })).resolves.toBeUndefined();
    });
});

describe("lookupCompany", () => {
    it("asks the RIPE database about the visitor's network", async () => {
        await lookupCompany();
        expect(ripeOrgName).toHaveBeenCalledWith("84.150.12.77", expect.anything());
    });

    it("returns nothing when the address is unknown", async () => {
        ownIp.mockResolvedValue(null);
        expect(await lookupCompany()).toBeNull();
        expect(asHolder).not.toHaveBeenCalled();
    });

    it("gives up after 3000 ms", async () => {
        vi.useFakeTimers();
        asHolder.mockImplementation(() => new Promise(() => {}));
        const result = lookupCompany();
        await vi.advanceTimersByTimeAsync(3000);
        await expect(result).resolves.toBeNull();
    });
});
