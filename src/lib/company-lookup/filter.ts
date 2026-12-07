import providers from "./providers.json";

export type CompanyResult = { company: string; source: "ripe" | "asn" };

// Legal forms that mark a name as an organization's, matched as whole words.
// Long forms match in any case. Short forms match as written or in capitals,
// so "AS" and "AB" count and the words "as" and "ab" do not.
const LONG_LEGAL_FORMS = [
    "GmbH", "gGmbH", "KGaA", "Limited", "Aktiengesellschaft", "Corporation", "Incorporated",
    "Company", "S.p.A.", "S.r.l.", "S.A.S.", "Sp. z o.o.", "s.r.o.",
];
const SHORT_LEGAL_FORMS = [
    "AG", "SE", "KG", "UG", "OHG", "GbR", "mbH", "e.V.", "eG", "Ltd", "Inc", "LLC", "Corp",
    "B.V.", "N.V.", "S.A.", "SRL", "SAS", "AB", "A/S", "AS", "ApS", "Oy", "plc", "Pty",
];

// Words that mark a university or research institute, which often has no legal form.
const INSTITUTION_WORDS = [
    "Universität", "Universitaet", "University", "Hochschule", "Institut",
    "Institute", "Fraunhofer", "Max-Planck", "Max Planck", "Helmholtz",
    "Rechenzentrum", "Forschungszentrum",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const wholeWords = (forms: string[], flags: string) =>
    new RegExp(`(?:^|[\\s,(])(?:${forms.map(escape).join("|")})(?=$|[\\s,.)])`, flags);

const LONG_LEGAL_FORM_PATTERN = wholeWords(LONG_LEGAL_FORMS, "i");
const SHORT_LEGAL_FORM_PATTERN = wholeWords(
    SHORT_LEGAL_FORMS.flatMap((f) => [f, f.toUpperCase()]),
    "",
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
    if (LONG_LEGAL_FORM_PATTERN.test(name) || SHORT_LEGAL_FORM_PATTERN.test(name)) return true;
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
