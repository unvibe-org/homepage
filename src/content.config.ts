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

export const collections = { blog };
