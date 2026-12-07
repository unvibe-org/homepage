import { describe, expect, it } from "vitest";
import { cleanHolder, isOrganization, isProvider, pickCompany } from "./filter";

describe("cleanHolder", () => {
    it("takes the name after the handle and dash", () => {
        expect(cleanHolder("GOOGLE - Google LLC")).toBe("Google LLC");
    });

    it("drops a leading handle without a dash", () => {
        expect(cleanHolder("SIEMENS-AS Siemens AG")).toBe("Siemens AG");
    });
});

describe("isProvider", () => {
    it("knows a provider by name and AS number", () => {
        expect(isProvider("Deutsche Telekom AG", 3320)).toBe(true);
    });

    it("knows a provider by AS number alone", () => {
        expect(isProvider("Some Name", 62044)).toBe(true);
    });

    it("knows a coworking space by name", () => {
        expect(isProvider("WERK1 Muenchen GmbH")).toBe(true);
    });

    it("lets a company through", () => {
        expect(isProvider("QuantumDiamonds GmbH", 64500)).toBe(false);
    });
});

describe("isOrganization", () => {
    it("keeps a name with a legal form", () => {
        expect(isOrganization("QuantumDiamonds GmbH")).toBe(true);
    });

    it("keeps a research society without a legal form", () => {
        expect(isOrganization("Max-Planck-Gesellschaft")).toBe(true);
    });

    it("keeps a university", () => {
        expect(isOrganization("Technische Universitaet Muenchen")).toBe(true);
    });

    it("drops a name that is a person's", () => {
        expect(isOrganization("Max Mustermann IT-Service")).toBe(false);
    });

    it("does not read a legal form inside a word", () => {
        expect(isOrganization("Agnes Seidl")).toBe(false);
    });
});

describe("pickCompany", () => {
    it("prefers the RIPE name over the provider's AS", () => {
        expect(
            pickCompany("TWAICE Technologies GmbH", {
                asn: 3320,
                holder: "DTAG Internet service provider operations",
            }),
        ).toEqual({ company: "TWAICE Technologies GmbH", source: "ripe" });
    });

    it("drops a cloud provider's AS", () => {
        expect(pickCompany(null, { asn: 15169, holder: "GOOGLE - Google LLC" })).toBeNull();
    });

    it("uses the AS holder when there is no RIPE name", () => {
        expect(pickCompany(null, { asn: 64500, holder: "EXAMPLE-AS Example SE" })).toEqual({
            company: "Example SE",
            source: "asn",
        });
    });

    it("drops a provider's own RIPE name", () => {
        expect(
            pickCompany("Deutsche Telekom AG", {
                asn: 3320,
                holder: "DTAG Internet service provider operations",
            }),
        ).toBeNull();
    });

    it("drops a person's name", () => {
        expect(pickCompany("Max Mustermann IT-Service", null)).toBeNull();
    });

    it("uses the AS holder for a network outside the RIPE region", () => {
        expect(pickCompany(null, { asn: 64501, holder: "ACME-AS - Acme Inc." })).toEqual({
            company: "Acme Inc.",
            source: "asn",
        });
    });
});
