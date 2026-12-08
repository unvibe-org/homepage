import { getCollection, type CollectionEntry } from "astro:content";

export type Issue = CollectionEntry<"newsletter">;

export async function getIssues(): Promise<Issue[]> {
    const issues = await getCollection("newsletter");
    return issues.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
