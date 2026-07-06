import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI: GoogleGenerativeAI | null = null;

/**
 * Gets a configured Gemini model instance with default generation configurations.
 * Initializes the client lazily to avoid throwing errors during build-time module resolution.
 * 
 * @param modelName The model identifier, defaults to "gemini-2.5-flash"
 * @param responseMimeType Optional mime type constraint, e.g., "application/json"
 * @param temperature Optional temperature setting
 * @param systemInstruction Optional system instructions for the model
 */
export function getGeminiModel(
  modelName: string = "gemini-2.5-flash",
  responseMimeType?: string,
  temperature?: number,
  systemInstruction?: string
) {
  const apiKey = process.env.GEMINI_API_KEY || "";
  
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is required but was not found in environment variables.");
  }

  if (!genAI) {
    genAI = new GoogleGenerativeAI(apiKey);
  }

  return genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      ...(responseMimeType ? { responseMimeType } : {}),
      ...(temperature !== undefined ? { temperature } : {}),
    },
    ...(systemInstruction ? { systemInstruction } : {}),
  });
}
