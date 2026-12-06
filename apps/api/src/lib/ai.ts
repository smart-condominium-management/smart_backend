import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env";
import { Language } from "@smart-condo/contracts";

export interface TranslationResult {
  titleAm: string;
  titleOm: string;
  titleEn: string;
  bodyAm: string;
  bodyOm: string;
  bodyEn: string;
  summaryAm: string[];
  summaryOm: string[];
  summaryEn: string[];
  aiStatus: "OK" | "FALLBACK";
}

/**
 * Translates text and generates summaries in all 3 languages.
 * If AI_MODE=mock, returns dummy translations.
 * If AI_MODE=live, calls Gemini.
 */
export async function translateAndSummarize(
  title: string,
  body: string,
  originalLang: Language
): Promise<TranslationResult> {
  // 1. Mock Mode (for reliable demos)
  if (env.AI_MODE === "mock") {
    return getMockResult(title, body, originalLang);
  }

  // 2. Live Mode (Gemini)
  if (!env.GEMINI_API_KEY) {
    console.warn("⚠️ AI_MODE=live but GEMINI_API_KEY is missing. Falling back to mock.");
    return getMockResult(title, body, originalLang);
  }

  try {
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
You are a professional trilingual translator for a condominium management system in Ethiopia.
You must translate the following text from ${originalLang} into the other two languages (AM, OM, EN).
You must also provide a 3-bullet-point summary in EACH language.

Original Language: ${originalLang}
Title: ${title}
Body: ${body}

Return ONLY a valid JSON object with the following exact structure. Do not include markdown formatting or code blocks.
{
  "titleAm": "...",
  "titleOm": "...",
  "titleEn": "...",
  "bodyAm": "...",
  "bodyOm": "...",
  "bodyEn": "...",
  "summaryAm": ["point 1", "point 2", "point 3"],
  "summaryOm": ["point 1", "point 2", "point 3"],
  "summaryEn": ["point 1", "point 2", "point 3"]
}
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Clean up potential markdown formatting (e.g., ```json ... ```)
    const cleanJson = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
    
    const parsed = JSON.parse(cleanJson) as TranslationResult;
    return { ...parsed, aiStatus: "OK" };

  } catch (error) {
    console.error("❌ AI translation failed:", error);
    // Fallback to mock/partial data so the announcement still publishes
    return getMockResult(title, body, originalLang, "FALLBACK");
  }
}

/**
 * Mock implementation. It returns the original text for the original language
 * and appends "[MOCK TRANSLATION]" for the others, so you can visibly see it works.
 */
function getMockResult(
  title: string,
  body: string,
  originalLang: Language,
  status: "OK" | "FALLBACK" = "OK"
): TranslationResult {
  const t = (text: string, lang: Language) =>
    lang === originalLang ? text : `[MOCK ${lang}] ${text}`;

  const s = (text: string) => [
    `Summary point 1: ${text.slice(0, 20)}...`,
    `Summary point 2: ${text.slice(0, 20)}...`,
    `Summary point 3: ${text.slice(0, 20)}...`,
  ];

  return {
    titleAm: t(title, "AM"),
    titleOm: t(title, "OM"),
    titleEn: t(title, "EN"),
    bodyAm: t(body, "AM"),
    bodyOm: t(body, "OM"),
    bodyEn: t(body, "EN"),
    summaryAm: s(body),
    summaryOm: s(body),
    summaryEn: s(body),
    aiStatus: status,
  };
}