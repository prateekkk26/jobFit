import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { createAnthropicClient } from "@/lib/ai/client";
import { JDSchema } from "@/lib/schemas/jd";
import { ResumeSchema } from "@/lib/schemas/resume";

function buildOutputFormat<T extends z.ZodType>(schema: T) {
  try {
    return zodOutputFormat(schema);
  } catch {
    return {
      type: "json_schema" as const,
      schema: z.toJSONSchema(schema),
      parse: (content: string) => {
        const parsed = JSON.parse(content) as unknown;
        const result = schema.safeParse(parsed);

        if (!result.success) {
          throw new Error(
            `Failed to parse structured output: ${result.error.message}`,
          );
        }

        return result.data;
      },
    };
  }
}

function assertParsedOutput<T>(
  parsedOutput: T | null,
  stopReason: string | null,
): T {
  if (parsedOutput === null) {
    throw new Error(
      `No structured output returned (stop_reason: ${stopReason ?? "unknown"})`,
    );
  }

  return parsedOutput;
}

export async function extractResumeData(apiKey: string, resumeText: string) {
  const anthropic = createAnthropicClient(apiKey);
  const message = await anthropic.messages.parse({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    temperature: 0,
    messages: [
      {
        role: "user",
        content:
          "You are extracting structured data from resume text that was programmatically pulled from a PDF. Because of how PDF text extraction works, the text may not be in its original visual reading order — bullets, headers, and section content can appear out of sequence, and content from different sections (for example, one job's bullets appearing before another job's title) may be interleaved. Use semantic context — company names, dates, project names, and topical continuity — to correctly group bullets and details under the right job, project, or section, regardless of the order they appear in the raw text.\n\nExtract only information that is actually present in the text. Do not invent or infer values that are not clearly stated — for example, do not guess a phone number, email, or URL if it does not unambiguously appear in the text; omit the field instead.\n\nFor each role under experience, include every bullet point associated with that specific role, preserving the substance of the original wording rather than summarizing or compressing it.\n\nIf the text contains formatting artifacts, garbled characters, or fragments that appear corrupted (for example, multiple URLs concatenated together without a clear separator), omit the affected field entirely rather than including a malformed or guessed value.\n\nResume text:\n" +
          resumeText,
      },
    ],
    output_config: {
      format: buildOutputFormat(ResumeSchema),
    },
  });

  return assertParsedOutput(message.parsed_output, message.stop_reason);
}

export async function extractJDData(apiKey: string, jdText: string) {
  const anthropic = createAnthropicClient(apiKey);
  const message = await anthropic.messages.parse({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    temperature: 0,
    messages: [
      {
        role: "user",
        content:
          "You are extracting structured data from a job description. Source text varies widely in formatting — some JDs use explicit section labels like 'Requirements' or 'Must-Have Skills', others use informal labels like 'What You Need to Apply', 'Brownie Points', or 'We will be even happier if', and some bury requirements in prose. Use the semantic meaning of each section, not its literal heading, to decide whether something belongs in requiredSkills or niceToHaveSkills.\n\nFor requiredSkills and niceToHaveSkills, include ONLY named, concrete technologies, frameworks, programming languages, libraries, developer tools, or well-defined technical practices. Examples of what TO include: 'React', 'PostgreSQL', 'Next.js (App Router)', 'CI/CD', 'Git', 'GraphQL', 'Docker'.\n\nDo NOT include any of the following, even if they appear inside a 'requirements' or 'skills' section of the source text:\n- Years-of-experience requirements (e.g. '5+ years of experience', '1 year of React experience')\n- Soft skills, communication, or interpersonal traits (e.g. 'strong communicator', 'team player', 'self-motivated')\n- Abstract competency, seniority, or culture-fit phrases that don't name a specific technology (e.g. 'frontend architecture', 'system-level thinking', 'fast-paced environment', 'stakeholder management')\n- Generic responsibilities that aren't a distinct technical skill (e.g. 'bug fixing', 'web or mobile application development') unless they name a specific tool or method\n\nIf you are not confident an item is a concrete technical skill under these rules, leave it out entirely rather than including a best guess.\n\nIf the same skill is mentioned in multiple places in the source text (for example, once in a core requirements section and again in a 'nice to have' section), list it only ONCE, in whichever array reflects its strongest classification — prefer requiredSkills if there is any ambiguity about which list it belongs in. Do not list the same skill in both arrays.\n\nJob description text:\n" +
          jdText,
      },
    ],
    output_config: {
      format: buildOutputFormat(JDSchema),
    },
  });

  return assertParsedOutput(message.parsed_output, message.stop_reason);
}
