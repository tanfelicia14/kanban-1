import { serverEnv } from "@/env";
import {
  AI_BREAKDOWN_MAX_ITEMS,
  aiBreakdownSchema,
  type AiBreakdownOutput,
} from "@/schemas/task";

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "AI_PROVIDER_ERROR") {
    super(message);
    this.name = "AiServiceError";
    this.status = status;
    this.code = code;
  }
}

const SYSTEM_PROMPT = [
  "Kamu asisten perencana Kanban berbahasa Indonesia.",
  "Pecah 1 tugas besar menjadi 4-8 langkah konkret yang langsung bisa dikerjakan.",
  `Balas HANYA JSON valid: {"tasks":[{"title":"...","description":"...","priority":"low|medium|high","assignee":null,"isInnovation":false}]}.`,
  `Maksimal ${AI_BREAKDOWN_MAX_ITEMS} item. Judul singkat (maks 8 kata), deskripsi 1 kalimat pendek (maks 12 kata).`,
  "Tandai maksimal 1 kartu paling berdampak dengan isInnovation: true, sisanya false.",
].join(" ");

function buildUserMessage(prompt: string, members?: string): string {
  const cleanMembers = members?.trim();
  if (!cleanMembers) {
    return `Tugas besar: ${prompt}. Isi "assignee": null untuk semua item.`;
  }
  return `Tugas besar: ${prompt}. Bagikan "assignee" secara wajar dari daftar anggota ini: ${cleanMembers}.`;
}

const DEFAULT_BASE_URLS: Record<string, string> = {
  sekai: "https://api.sekaigateway.xyz/v1",
  openai: "https://api.openai.com/v1",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

const DEFAULT_MODELS: Record<string, string> = {
  sekai: "ds/deepseek-v4-flash",
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  groq: "llama-3.3-70b-versatile",
  openrouter: "openai/gpt-4o-mini",
};

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function parseAiJson(rawText: string): AiBreakdownOutput {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripCodeFences(rawText));
  } catch {
    throw new AiServiceError(
      "Respons AI bukan format JSON yang valid.",
      502,
      "AI_INVALID_JSON",
    );
  }

  if (
    parsedJson &&
    typeof parsedJson === "object" &&
    "tasks" in parsedJson &&
    Array.isArray((parsedJson as { tasks: unknown }).tasks)
  ) {
    (parsedJson as { tasks: unknown[] }).tasks = (
      parsedJson as { tasks: unknown[] }
    ).tasks.slice(0, AI_BREAKDOWN_MAX_ITEMS);
  }

  const validated = aiBreakdownSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AiServiceError(
      "Format daftar tugas dari AI tidak sesuai skema.",
      502,
      "AI_SCHEMA_MISMATCH",
    );
  }

  return validated.data;
}

async function callGemini(
  apiKey: string,
  model: string,
  userMessage: string,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userMessage }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    throw new AiServiceError(
      `Provider Gemini mengembalikan status ${res.status}.`,
      res.status === 429 ? 429 : 502,
      res.status === 429 ? "RATE_LIMITED" : "AI_PROVIDER_ERROR",
    );
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AiServiceError(
      "Provider Gemini tidak mengembalikan isi jawaban.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }
  return text;
}

const jsonModeUnsupportedEndpoints = new Set<string>();

async function callOpenAiCompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  userMessage: string,
): Promise<string> {
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const sendRequest = async (useJsonMode: boolean) => {
    try {
      return await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 750,
          stream: false,
          ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userMessage },
          ],
        }),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new AiServiceError(
          "AI terlalu lama merespons. Coba lagi.",
          504,
          "AI_TIMEOUT",
        );
      }
      throw new AiServiceError(
        "Tidak dapat menghubungi layanan AI. Periksa koneksi internet lalu coba lagi.",
        502,
        "AI_NETWORK_ERROR",
      );
    }
  };

  const tryJsonMode = !jsonModeUnsupportedEndpoints.has(endpoint);
  let res = await sendRequest(tryJsonMode);
  if (tryJsonMode && res.status === 400) {
    jsonModeUnsupportedEndpoints.add(endpoint);
    res = await sendRequest(false);
  }

  const data = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string | null } }>;
  } | null;

  if (!res.ok) {
    const detail = data?.error?.message;
    throw new AiServiceError(
      detail || `Permintaan ke AI gagal (HTTP ${res.status}). Coba lagi sebentar.`,
      res.status === 429 ? 429 : 502,
      res.status === 429 ? "RATE_LIMITED" : "AI_PROVIDER_ERROR",
    );
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new AiServiceError(
      "AI mengirim respons kosong. Coba kirim tugas lagi.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }
  return text;
}

/**
 * Generates up to 10 structured Kanban sub-tasks from a high-level user prompt
 * using the configured AI provider in serverEnv.
 */
export async function generateTaskBreakdown(
  prompt: string,
  members?: string,
): Promise<AiBreakdownOutput> {
  const apiKey = serverEnv.SEKAI_API_KEY || serverEnv.AI_API_KEY;
  const provider = (
    serverEnv.AI_PROVIDER || (serverEnv.SEKAI_API_KEY ? "sekai" : "sekai")
  ).toLowerCase();

  if (!apiKey) {
    throw new AiServiceError(
      "API key AI belum diatur. Isi SEKAI_API_KEY di .env.local.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const userMessage = buildUserMessage(prompt, members);
  const model =
    serverEnv.AI_MODEL || DEFAULT_MODELS[provider] || "ds/deepseek-v4-flash";

  if (provider === "gemini") {
    const rawText = await callGemini(apiKey, model, userMessage);
    return parseAiJson(rawText);
  }

  const baseUrl =
    serverEnv.AI_BASE_URL ||
    DEFAULT_BASE_URLS[provider] ||
    DEFAULT_BASE_URLS.sekai;
  const rawText = await callOpenAiCompatible(
    baseUrl,
    apiKey,
    model,
    userMessage,
  );
  return parseAiJson(rawText);
}
