import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { outclassOpenAIModel } from "../openai-model";

const instructions = "Write age-appropriate learning content. Use the supplied skill descriptions as reference data. "
  + "Return concise, original content with one defensible answer per multiple-choice item and plausible distractors. "
  + "Use realistic mistakes as distractors. Match grammatical form, specificity, units and approximate length. "
  + "Avoid all/none options, easy absolutes, and clues such as only the right answer containing an explanation. "
  + "Keep examples safe for learners, use plain text, and never include personal data, links, or requests for secrets. "
  + "Set mentalMathOnly to true only when a question specifically assesses mental calculation. Use false for other questions and challenges. "
  + "Sandbox exercises must model the target skill using domain-specific inputs and test assertions. "
  + "Use the supplied expression grammar. Code examples must not access files, networks, or the environment.";

export function createGenerationProvider(systemInstructions = instructions, signal?: AbortSignal) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const client = new OpenAI({ apiKey, timeout: 15_000, maxRetries: 0 });
  return async <Output>(schema: z.ZodType<Output>, name: string, input: object): Promise<unknown> => {
    const model = outclassOpenAIModel();
    const response = await client.responses.create({
      model,
      instructions: systemInstructions,
      input: JSON.stringify(input),
      max_output_tokens: name === "study_reply" ? 550 : 4200,
      ...(model === "gpt-6-luna" && { reasoning: { effort: "low" as const } }),
      ...(model.startsWith("gpt-5-mini") && { reasoning: { effort: "minimal" as const } }),
      store: false,
      text: { format: zodTextFormat(schema, name) },
    }, { signal });
    if (response.status !== "completed" || !response.output_text) return null;
    return response.output_text;
  };
}

export type GenerationProvider = NonNullable<ReturnType<typeof createGenerationProvider>>;

export async function getValidatedGeneration<T>(
  provider: GenerationProvider,
  schema: z.ZodType<T>,
  name: string,
  input: object,
  isUsable: (value: T) => boolean,
): Promise<T | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let output: unknown;
    try {
      output = await provider(schema, name, input);
    } catch {
      return null;
    }
    if (output === null) return null;

    if (typeof output === "string") {
      try {
        output = JSON.parse(output);
      } catch {
        continue;
      }
    }
    const parsed = schema.safeParse(output);
    if (parsed.success && isUsable(parsed.data)) return parsed.data;
  }
  return null;
}
