export function outclassOpenAIModel() {
  return process.env.OUTCLASS_OPENAI_MODEL?.trim() || "gpt-6-luna";
}
