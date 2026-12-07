import providers from "./providers.json";

export type CompanyResult = { company: string; source: "ripe" | "asn" };

// Legal forms that mark a name as an organization's. Matched as whole words.
const LEGAL_FORMS = [
    "GmbH", "AG", "SE", "KG", "KGaA", "UG", "e.V.", "eG", "Ltd", "Limited",
    "Inc", "LLC", "Corp", "B.V.", "N.V.", "S.A.", "S.p.A.", "AB", "A/S", "Oy", "plc",
];

// Words that mark a university or research institute, which often has no legal form.
const INSTITUTION_WORDS = [
    "Universität", "Universitaet", "University", "Hochschule", "Institut",
    "Institute", "Fraunhofer", "Max-Planck", "Helmholtz",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const LEGAL_FORM_PATTERN = new RegExp(
    `(?:^|[\\s,(])(?:${LEGAL_FORMS.map(escape).join("|")})(?=$|[\\s,.)])`,
    "i",
);

const providerAsns = new Set<number>(providers.asns);
const providerNames = providers.names.map((n) => n.toLowerCase());

export function cleanHolder(holder: string): string {
    const dash = holder.indexOf(" - ");
    if (dash !== -1) return holder.slice(dash + 3).trim();
    const withoutHandle = holder.replace(/^[A-Z0-9-]+\s+/, "").trim();
    return withoutHandle || holder.trim();
}

export function isProvider(name: string, asn?: number): boolean {
    if (asn !== undefined && providerAsns.has(asn)) return true;
    const lower = name.toLowerCase();
    return providerNames.some((p) => lower.includes(p));
}

export function isOrganization(name: string): boolean {
    if (LEGAL_FORM_PATTERN.test(name)) return true;
    const lower = name.toLowerCase();
    return INSTITUTION_WORDS.some((w) => lower.includes(w.toLowerCase()));
}

export function pickCompany(
    ripeName: string | null,
    as: { asn: number; holder: string } | null,
): CompanyResult | null {
    if (ripeName && !isProvider(ripeName) && isOrganization(ripeName)) {
        return { company: ripeName.trim(), source: "ripe" };
    }
    if (as) {
        const holder = cleanHolder(as.holder);
        if (!isProvider(holder, as.asn) && isOrganization(holder)) {
            return { company: holder, source: "asn" };
        }
    }
    return null;
}
