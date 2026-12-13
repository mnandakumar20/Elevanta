import { generateCuratedInterviewPrep } from "./curatedInterviewPrepProvider.js";

const CURATED_NOTICE =
  "These questions are selected from Elevanta's curated bank using the role details you provided.";

const providers = new Map([
  ["curated", { generate: generateCuratedInterviewPrep }],
]);

export function registerInterviewPrepProvider(name, provider) {
  if (
    typeof name !== "string" ||
    !name.trim() ||
    !provider ||
    typeof provider.generate !== "function"
  ) {
    throw new TypeError("An interview prep provider needs a name and generate function.");
  }

  providers.set(name.trim().toLowerCase(), provider);
}

export async function generateInterviewPrep(input) {
  const curatedProvider = providers.get("curated");
  const aiEnabled = process.env.AI_ENABLED === "true";
  const providerName = (process.env.AI_PROVIDER || "curated").trim().toLowerCase();

  if (aiEnabled && providerName !== "curated") {
    const provider = providers.get(providerName);
    if (provider) {
      try {
        const providerConfig = {
          apiKey: process.env.GEMINI_API_KEY || "",
          model: process.env.GEMINI_MODEL || "",
        };
        const result = await provider.generate(input, providerConfig);
        return {
          ...result,
          provider: result.provider || providerName,
          providerLabel: result.providerLabel || "Interview Practice Questions",
          notice: result.notice || "",
        };
      } catch {
        const fallback = await curatedProvider.generate(input);
        return {
          ...fallback,
          notice: fallback.notice || CURATED_NOTICE,
        };
      }
    }

    const fallback = await curatedProvider.generate(input);
    return {
      ...fallback,
      notice: fallback.notice || CURATED_NOTICE,
    };
  }

  const result = await curatedProvider.generate(input);
  return {
    ...result,
    notice: result.notice || CURATED_NOTICE,
  };
}
