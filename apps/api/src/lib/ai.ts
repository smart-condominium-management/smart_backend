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
// ---------------------------------------------------------------- maintenance triage

export interface TriageResult {
  category: "PLUMBING" | "ELECTRICAL" | "STRUCTURAL" | "ELEVATOR" | "CLEANING" | "SECURITY" | "NOISE" | "OTHER";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  confidence: number;
  reason: string;
  suggestion: string;   // NEW
  aiStatus: "OK" | "FALLBACK";
}

export async function triageMaintenance(
  title: string,
  description: string,
  imagePath?: string
): Promise<TriageResult> {
  if (env.AI_MODE === "mock") {
    return mockTriage(title, description);
  }

  if (!env.GEMINI_API_KEY) {
    console.warn("⚠️ AI_MODE=live but GEMINI_API_KEY is missing. Falling back to mock.");
    return mockTriage(title, description);
  }

  try {
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
You are an AI triage assistant for a condominium maintenance system in Ethiopia.
Categorize the following maintenance issue into ONE of these categories:
PLUMBING, ELECTRICAL, STRUCTURAL, ELEVATOR, CLEANING, SECURITY, NOISE, OTHER.

Assign a priority: LOW, MEDIUM, HIGH, or URGENT.
Provide a confidence score between 0 and 1.
Provide a short one-sentence reason.
Provide a short one-sentence suggestion for what the resident should do next (e.g., "Turn off the water valve and contact a plumber").

Title: ${title}
Description: ${description}

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "category": "...",
  "priority": "...",
  "confidence": 0.0,
  "reason": "...",
  "suggestion": "..."
}
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleanJson = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanJson);

    return {
      ...parsed,
      aiStatus: "OK",
    };
  } catch (error) {
    console.error("❌ AI triage failed:", error);
    return mockTriage(title, description, "FALLBACK");
  }
}

function mockTriage(
  title: string,
  description: string,
  status: "OK" | "FALLBACK" = "OK"
): TriageResult {
  const text = `${title} ${description}`.toLowerCase();

  const rules: {
    keywords: string[];
    category: TriageResult["category"];
    priority: TriageResult["priority"];
    reason: string;
    suggestion: string;
  }[] = [
    {
      keywords: ["water", "leak", "pipe", "sink", "toilet", "plumbing", "drain", "faucet", "ውሃ", "ፍሳሽ", "ቧንቧ"],
      category: "PLUMBING",
      priority: "HIGH",
      reason: "Water-related keywords detected; likely plumbing issue.",
      suggestion: "Turn off the water supply valve near the leak, then contact the building plumber. Avoid using the sink until it's fixed.",
    },
    {
      keywords: ["electric", "power", "light", "socket", "wiring", "shock", "spark", "መብራት", "ኤሌክትሪክ"],
      category: "ELECTRICAL",
      priority: "URGENT",
      reason: "Electrical keywords detected; potentially dangerous.",
      suggestion: "Switch off the circuit breaker for that area immediately. Do not touch exposed wiring. Call a licensed electrician urgently.",
    },
    {
      keywords: ["elevator", "lift", "asensor", "አሳንሰር"],
      category: "ELEVATOR",
      priority: "URGENT",
      reason: "Elevator issue; potential safety hazard.",
      suggestion: "Do not use the elevator. Notify the building guard and management immediately. Call the elevator maintenance company.",
    },
    {
      keywords: ["wall", "ceiling", "roof", "crack", "structural", "ግድግድ"],
      category: "STRUCTURAL",
      priority: "HIGH",
      reason: "Structural damage keywords detected.",
      suggestion: "Avoid the area if possible. Take clear photos. Contact a structural engineer for inspection before any repair.",
    },
    {
      keywords: ["noise", "loud", "party", "music", "ጩኸት"],
      category: "NOISE",
      priority: "MEDIUM",
      reason: "Noise complaint detected.",
      suggestion: "Note the time and source of the noise. Contact the building guard or the neighbor directly to resolve amicably.",
    },
    {
      keywords: ["dirty", "trash", "garbage", "cleaning", "ቆሻሻ"],
      category: "CLEANING",
      priority: "LOW",
      reason: "Cleaning-related issue.",
      suggestion: "Report to the building cleaning staff for routine cleanup. If it's a health hazard, escalate to management.",
    },
    {
      keywords: ["security", "guard", "theft", "break", "ጥበቃ"],
      category: "SECURITY",
      priority: "HIGH",
      reason: "Security-related issue.",
      suggestion: "Contact the building security immediately. If a crime occurred, also inform the local police. Document what you saw.",
    },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return {
        category: rule.category,
        priority: rule.priority,
        confidence: 0.91,
        reason: rule.reason,
        suggestion: rule.suggestion,
        aiStatus: status,
      };
    }
  }

  return {
    category: "OTHER",
    priority: "MEDIUM",
    confidence: 0.65,
    reason: "No matching keywords; requires manual review.",
    suggestion: "Please describe the issue in more detail. The building admin will review and may contact you for more information.",
    aiStatus: status,
  };
}