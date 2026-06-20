import type { MessageStream } from "@anthropic-ai/sdk/lib/MessageStream";
import { createAnthropicClient } from "@/lib/ai/client";
import type { JD, MatchResult, Resume } from "@/lib/matching/score";

const HONESTY_CONSTRAINT = `When rewriting resume bullets, follow this constraint strictly:

- Only reference a skill, tool, or technology if there is genuine evidence
  for it somewhere in the candidate's resume — either explicitly listed in
  their skills, or clearly demonstrated through their actual experience or
  project descriptions.
- Evidence doesn't need to use the job description's exact words. If the
  resume shows real work that reasonably implies a skill (for example,
  using a Git-based platform like Bitbucket implies Git experience), you
  may rephrase the bullet using language closer to the job description's
  terminology, because the underlying work genuinely supports it.
- Never invent, imply, or suggest a skill, technology, or achievement that
  has no real basis anywhere in the candidate's resume. If a required or
  missing skill has zero supporting evidence in the resume, do not
  fabricate a bullet claiming it — leave that gap unaddressed rather than
  inventing experience to fill it.
- When in doubt about whether something counts as genuine evidence, err
  on the side of NOT claiming it.`;

export type SuggestionMessageStream = MessageStream & {
  textStream: AsyncIterable<string>;
};

export function buildSuggestionPrompt(
  resume: Resume,
  jd: JD,
  matchResult: MatchResult,
): string {
  return `${HONESTY_CONSTRAINT}

---

Resume data:
${JSON.stringify(resume, null, 2)}

---

Job description data:
${JSON.stringify(jd, null, 2)}

---

Match result:
- Score: ${matchResult.score}/100
- matchedRequired: ${JSON.stringify(matchResult.matchedRequired)}
- missingRequired: ${JSON.stringify(matchResult.missingRequired)}
- matchedNiceToHave: ${JSON.stringify(matchResult.matchedNiceToHave)}
- missingNiceToHave: ${JSON.stringify(matchResult.missingNiceToHave)}
- matchedFromExperience: ${JSON.stringify(matchResult.matchedFromExperience)}

---

Select 2-4 bullets from the candidate's experience that would benefit most from being rephrased to better align with this job description — prioritize bullets that relate to missingRequired or matchedFromExperience skills, since these represent the biggest opportunities to better communicate relevant experience. For each one, show the ORIGINAL bullet and your REWRITTEN version, clearly labeled, so the candidate can see exactly what changed. Format the output as clean markdown.`;
}

function createTextStream(stream: MessageStream): AsyncIterable<string> {
  return {
    [Symbol.asyncIterator]() {
      const queue: string[] = [];
      let resolveNext: ((value: IteratorResult<string>) => void) | null = null;
      let streamError: Error | null = null;
      let ended = false;

      const flush = () => {
        if (resolveNext) {
          if (queue.length > 0) {
            const value = queue.shift()!;
            const resolve = resolveNext;
            resolveNext = null;
            resolve({ value, done: false });
          } else if (streamError) {
            const resolve = resolveNext;
            resolveNext = null;
            resolve({ value: undefined, done: true });
          } else if (ended) {
            const resolve = resolveNext;
            resolveNext = null;
            resolve({ value: undefined, done: true });
          }
        }
      };

      stream.on("text", (delta: string) => {
        queue.push(delta);
        flush();
      });

      stream.on("error", (error: Error) => {
        streamError = error;
        flush();
      });

      stream.on("end", () => {
        ended = true;
        flush();
      });

      return {
        next: () => {
          if (streamError) {
            return Promise.reject(streamError);
          }

          if (queue.length > 0) {
            return Promise.resolve({ value: queue.shift()!, done: false });
          }

          if (ended) {
            return Promise.resolve({ value: undefined, done: true });
          }

          return new Promise<IteratorResult<string>>((resolve) => {
            resolveNext = resolve;
          });
        },
      };
    },
  };
}

const SUGGESTION_MODEL = "claude-sonnet-4-6";
const SUGGESTION_MAX_TOKENS = 1500;

function createSuggestionStreamParams(
  resume: Resume,
  jd: JD,
  matchResult: MatchResult,
) {
  return {
    model: SUGGESTION_MODEL,
    max_tokens: SUGGESTION_MAX_TOKENS,
    messages: [
      {
        role: "user" as const,
        content: buildSuggestionPrompt(resume, jd, matchResult),
      },
    ],
  };
}

export async function generateSuggestions(
  apiKey: string,
  resume: Resume,
  jd: JD,
  matchResult: MatchResult,
): Promise<string> {
  const anthropic = createAnthropicClient(apiKey);
  const message = await anthropic.messages.create(
    createSuggestionStreamParams(resume, jd, matchResult),
  );

  const textBlock = message.content.find((block) => block.type === "text");

  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text content returned from suggestion generation");
  }

  return textBlock.text;
}

export function generateSuggestionsStream(
  apiKey: string,
  resume: Resume,
  jd: JD,
  matchResult: MatchResult,
): SuggestionMessageStream {
  const anthropic = createAnthropicClient(apiKey);
  const stream = anthropic.messages.stream(
    createSuggestionStreamParams(resume, jd, matchResult),
  );

  return Object.assign(stream, {
    textStream: createTextStream(stream),
  });
}
