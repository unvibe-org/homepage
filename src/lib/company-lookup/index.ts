// Company lookup for analytics: names the organization that holds the
// visitor's network, from public RIPE NCC data, and adds that name to the
// visit's PostHog events. The address stays in a local variable for the length
// of the lookup. It is never sent to PostHog or written to the browser.

import { pickCompany, type CompanyResult } from "./filter";
import { fetchAsHolder, fetchOwnIp, fetchRipeOrgName, networkPrefix } from "./ripe";

type PostHogLike = {
    register(properties: object): void;
    capture(event: string, properties?: object): void;
};

async function lookup(signal: AbortSignal): Promise<CompanyResult | null> {
    const ip = await fetchOwnIp(signal);
    if (!ip) return null;
    const [as, ripeName] = await Promise.all([
        fetchAsHolder(ip, signal),
        fetchRipeOrgName(networkPrefix(ip), signal),
    ]);
    return pickCompany(ripeName, as);
}

export async function lookupCompany(timeoutMs = 3000): Promise<CompanyResult | null> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<null>((resolve) => {
        timer = setTimeout(() => {
            controller.abort();
            resolve(null);
        }, timeoutMs);
    });
    try {
        return await Promise.race([lookup(controller.signal), timeout]);
    } finally {
        clearTimeout(timer);
    }
}

export async function runCompanyLookup(opts: {
    enabled: boolean;
    posthog: PostHogLike | undefined;
    gpc: boolean | undefined;
}): Promise<void> {
    if (!opts.enabled || opts.gpc === true || !opts.posthog) return;
    try {
        const result = await lookupCompany();
        if (!result) return;
        opts.posthog.register({ company_name: result.company, company_source: result.source });
        opts.posthog.capture("company_identified");
    } catch {
        // A blocked request, an unexpected answer, or a timeout: the page works as before.
    }
}
