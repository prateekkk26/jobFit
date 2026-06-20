import { z } from "zod";
import { JDSchema } from "@/lib/schemas/jd";
import { ResumeSchema } from "@/lib/schemas/resume";

export type Resume = z.infer<typeof ResumeSchema>;
export type JD = z.infer<typeof JDSchema>;

export type MatchResult = {
  score: number;
  matchedRequired: string[];
  missingRequired: string[];
  matchedNiceToHave: string[];
  missingNiceToHave: string[];
  /** Skills matched only via experience/project text, not the skills list. */
  matchedFromExperience: string[];
};

/**
 * Normalizes a skill string so comparisons are less sensitive to formatting
 * differences between resumes and job descriptions.
 *
 * Resumes and JDs often describe the same skill differently — e.g. "React"
 * vs "React.js", or "REST APIs" vs "Rest API". Naive string equality would
 * produce false negatives, so we canonicalize before matching.
 */
export function normalizeSkill(skill: string): string {
  let s = skill.toLowerCase().trim();

  s = s.replace(/\.(js|ts|py)$/i, "");
  s = s.replace(/[/(),]/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  // Simple plural handling only (single trailing "s", not full stemming) —
  // good enough for short technical terms like "apis" → "api", and safer
  // than broader heuristics that risk false matches.
  s = s.replace(/s$/, "");

  return s;
}

/**
 * Returns true when two skills refer to the same capability after normalization.
 *
 * Uses exact match after normalization only. Substring containment was removed
 * because it caused false positives between genuinely different technologies
 * that share a prefix (e.g. "React" vs "React Native", "Java" vs "JavaScript").
 * Pluralization and suffix variants are handled by normalizeSkill instead.
 */
export function skillsMatch(skillA: string, skillB: string): boolean {
  const a = normalizeSkill(skillA);
  const b = normalizeSkill(skillB);

  if (!a || !b) {
    return false;
  }

  return a === b;
}

/**
 * Builds a single searchable text block from everything the resume says,
 * not just the dedicated skills list. Experience bullets and project
 * descriptions often contain skill evidence that never appears in
 * resume.skills.
 */
export function buildResumeCorpus(resume: Resume): string {
  const parts: string[] = [
    resume.skills.join(" "),
    ...resume.experience.flatMap((entry) => [
      ...(entry.description ? [entry.description] : []),
      ...entry.bullets,
    ]),
    ...(resume.projects?.map((project) => project.description) ?? []),
  ];

  return parts.join(" ").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Checks whether a skill phrase appears verbatim (after light normalization)
 * inside a larger corpus of resume text.
 *
 * Intentionally simpler than skillsMatch — no suffix stripping — because
 * we're checking phrase containment in prose, not comparing two short
 * skill labels.
 */
export function skillMentionedInText(skill: string, corpus: string): boolean {
  const normalizedSkill = skill.toLowerCase().trim();
  if (!normalizedSkill) return false;

  // Escape regex special characters that commonly appear in skill
  // names (e.g. "C++", "C#", "Node.js", ".NET") so they're treated
  // as literal characters, not regex syntax.
  const escaped = normalizedSkill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // \b word boundaries prevent false positives like "Git" matching
  // inside "GitHub", or "Go" matching inside "Going" — the skill
  // must appear as its own word/token, not embedded in a longer one.
  const pattern = new RegExp(`\\b${escaped}\\b`, "i");
  return pattern.test(corpus);
}

function partitionSkills(
  jdSkills: string[],
  resumeSkills: string[],
  corpus: string,
): {
  matched: string[];
  missing: string[];
  matchedFromExperience: string[];
} {
  const matched: string[] = [];
  const missing: string[] = [];
  const matchedFromExperience: string[] = [];

  for (const jdSkill of jdSkills) {
    // Tier 1: skill explicitly listed in the resume's skills array.
    // High-confidence match — the candidate self-reported this skill.
    const matchedInSkillsList = resumeSkills.some((resumeSkill) =>
      skillsMatch(jdSkill, resumeSkill),
    );

    if (matchedInSkillsList) {
      matched.push(jdSkill);
      continue;
    }

    // Tier 2: skill not explicitly listed, but mentioned somewhere in
    // experience bullets or project descriptions. Lower-confidence
    // match — tracked separately in matchedFromExperience rather than
    // merged silently into the primary matched lists, since "mentioned
    // in passing" is weaker evidence than "explicitly claimed as a skill."
    if (skillMentionedInText(jdSkill, corpus)) {
      matched.push(jdSkill);
      matchedFromExperience.push(jdSkill);
    } else {
      missing.push(jdSkill);
    }
  }

  return { matched, missing, matchedFromExperience };
}

export function computeMatchScore(resume: Resume, jd: JD): MatchResult {
  const corpus = buildResumeCorpus(resume);
  const required = partitionSkills(jd.requiredSkills, resume.skills, corpus);
  const niceToHave = partitionSkills(
    jd.niceToHaveSkills,
    resume.skills,
    corpus,
  );

  const matchedFromExperience = [
    ...new Set([
      ...required.matchedFromExperience,
      ...niceToHave.matchedFromExperience,
    ]),
  ];

  const totalWeight =
    jd.requiredSkills.length * 2 + jd.niceToHaveSkills.length * 1;

  // Avoid NaN from dividing by zero when a JD lists no skills at all.
  // A score of 0 signals "nothing to measure" rather than a misleadingly
  // perfect or arbitrary score.
  if (totalWeight === 0) {
    return {
      score: 0,
      matchedRequired: required.matched,
      missingRequired: required.missing,
      matchedNiceToHave: niceToHave.matched,
      missingNiceToHave: niceToHave.missing,
      matchedFromExperience,
    };
  }

  const matchedWeight =
    required.matched.length * 2 + niceToHave.matched.length * 1;

  return {
    score: Math.round((matchedWeight / totalWeight) * 100),
    matchedRequired: required.matched,
    missingRequired: required.missing,
    matchedNiceToHave: niceToHave.matched,
    missingNiceToHave: niceToHave.missing,
    matchedFromExperience,
  };
}
