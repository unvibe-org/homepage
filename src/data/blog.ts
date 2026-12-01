import { getCollection, type CollectionEntry } from "astro:content";

// Every post ends on these two next steps. The reader runs an AI-built tool
// at a company that does not sell software, so the workshop booking call is
// the wrong door for them.
export const readinessCheckUrl = "https://tally.so/r/QK9d4p";
export const contactEmail = "dominik.grusemann@gmail.com";

export type Post = CollectionEntry<"blog">;

export async function getPosts(): Promise<Post[]> {
    const posts = await getCollection("blog");
    return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function readingMinutes(body: string | undefined): number {
    const words = (body ?? "").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
}
