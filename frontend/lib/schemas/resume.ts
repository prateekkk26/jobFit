import { z } from "zod";

export const ResumeSchema = z.object({
    name: z.string(),
    summary: z.string().optional(),
    email: z.email().optional(),
    skills: z.array(z.string()),
    experience: z.array(z.object({
        company: z.string(),
        title: z.string(),
        description: z.string().optional(),
        startDate: z.string(),
        endDate: z.string(),
        bullets: z.array(z.string()),
    })),
    education: z.array(z.object({
        school: z.string(),
        degree: z.string(),
        fieldOfStudy: z.string(),
        startDate: z.string(),
        endDate: z.string(),
    })).optional(),
    projects: z.array(z.object({
        name: z.string(),
        description: z.string(),
        url: z.url().optional(),
    })).optional(),
    links: z.object({
        linkedin: z.url().optional(),
        github: z.url().optional(),
        website: z.url().optional(),
    }).optional(),
})