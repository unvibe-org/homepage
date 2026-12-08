import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Published copies of the posts drafted in workshops/2-marketing/blog/.
// The file name (without .md) is the URL slug: /blog/<slug>/.
const blog = defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/content/blog" }),
    schema: z.object({
        title: z.string(),
        subtitle: z.string().optional(),
        // A prompt the reader can paste into a coding agent, shown under the title.
        agentPrompt: z.string().optional(),
        description: z.string(),
        date: z.coerce.date(),
    }),
});

// Published copies of the issues sent with MailerLite, drafted in
// workshops/2-marketing/channels/newsletter/. The file name is the send month
// (YYYY-MM) and the URL slug: /newsletter/<slug>/.
const newsletter = defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/content/newsletter" }),
    schema: z.object({
        // The subject line.
        title: z.string(),
        // The preview text.
        description: z.string(),
        // The day MailerLite sent the issue.
        date: z.coerce.date(),
    }),
});

export const collections = { blog, newsletter };
