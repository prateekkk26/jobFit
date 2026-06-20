import { z } from "zod";

export const JDSchema = z.object({
    title: z.string(),
    company: z.string().optional(),
    location: z.string().optional(),
    seniority: z.string().optional(),
    requiredSkills: z.array(z.string()),
    niceToHaveSkills: z.array(z.string()),
})