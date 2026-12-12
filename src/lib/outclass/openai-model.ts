export function ottoModel() {
  return process.env.OUTCLASS_OTTO_MODEL?.trim() || "gpt-6.3-astra";
}

export function outclassOpenAIModel() {
  return process.env.OUTCLASS_OPENAI_MODEL?.trim() || "gpt-6-luna";
}
