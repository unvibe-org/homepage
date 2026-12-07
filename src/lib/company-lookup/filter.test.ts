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

    it("knows the networks of iCloud Private Relay", () => {
        expect(isProvider("Akamai Technologies, Inc.", 36183)).toBe(true);
        expect(isProvider("Akamai International B.V.", 20940)).toBe(true);
        expect(isProvider("Fastly, Inc.", 54113)).toBe(true);
    });

    it("knows hosting companies and regional internet providers", () => {
        for (const asn of [8560, 6724, 51167, 60781, 16265, 9009, 31898, 8422, 9145, 60294, 20880]) {
            expect(isProvider("Some Name GmbH", asn), String(asn)).toBe(true);
        }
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

    it("keeps written-out and foreign legal forms", () => {
        for (const name of [
            "Bayerische Motoren Werke Aktiengesellschaft",
            "IBM Corporation",
            "Oracle Corporation",
            "Example Incorporated",
            "Mustermann OHG",
            "ACME S.r.l.",
            "Example SRL",
            "Example Sp. z o.o.",
            "Example s.r.o.",
            "Example ApS",
            "Example AS",
            "Example Pty Ltd",
            "Example gGmbH",
        ]) {
            expect(isOrganization(name), name).toBe(true);
        }
    });

    it("keeps legal forms written in capitals", () => {
        expect(isOrganization("EXAMPLE GMBH")).toBe(true);
        expect(isOrganization("EXAMPLE LTD")).toBe(true);
        expect(isOrganization("EXAMPLE INC.")).toBe(true);
    });

    it("keeps computing and research centers", () => {
        expect(isOrganization("Leibniz-Rechenzentrum")).toBe(true);
        expect(isOrganization("Forschungszentrum Juelich")).toBe(true);
        expect(isOrganization("Max Planck Gesellschaft")).toBe(true);
    });

    it("does not read a short legal form in an ordinary lowercase word", () => {
        expect(isOrganization("Data as a Service")).toBe(false);
        expect(isOrganization("Daten ab Werk")).toBe(false);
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
