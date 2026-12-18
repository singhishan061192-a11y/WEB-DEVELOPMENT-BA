import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

interface WishRequestBody {
  personName?: string;
  relationship?: string;
  eventType?: string;
  customLabel?: string;
  milestoneText?: string;
  hobbiesOrNotes?: string;
  tone?: string;
  length?: string;
  languageStyle?: string;
  includeEmojis?: boolean;
}

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

async function generateWithRetry(
  prompt: string,
  systemInstruction: string,
  maxRetries = 2
): Promise<{ variations: string[] }> {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              variations: {
                type: "array",
                items: { type: "string" },
                description: "Exactly 3 distinct personalized celebration wish variations.",
              },
            },
            required: ["variations"],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error("Gemini returned an empty response.");
      }

      const parsed = JSON.parse(rawText) as { variations?: unknown };
      if (!Array.isArray(parsed.variations) || parsed.variations.length === 0) {
        throw new Error("Gemini response did not include wish variations.");
      }

      const variations = parsed.variations
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .slice(0, 3);

      if (variations.length === 0) {
        throw new Error("No valid wish variations were returned.");
      }

      return { variations };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes("429") ||
        msg.includes("503") ||
        msg.includes("500") ||
        msg.includes("ECONNRESET") ||
        msg.includes("ETIMEDOUT");
      if (attempt < maxRetries && isRetryable) {
        await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post("/api/wishes/generate", async (req, res) => {
    try {
      const body = (req.body ?? {}) as WishRequestBody;
      const personName = (body.personName ?? "").trim();
      const relationship = (body.relationship ?? "Friend").trim();
      const eventType = (body.eventType ?? "Birthday").trim();
      const customLabel = (body.customLabel ?? "").trim();
      const milestoneText = (body.milestoneText ?? "").trim();
      const hobbiesOrNotes = (body.hobbiesOrNotes ?? "").trim();
      const tone = (body.tone ?? "Heartfelt").trim();
      const length = (body.length ?? "Medium message").trim();
      const languageStyle = (body.languageStyle ?? "English").trim();
      const includeEmojis = Boolean(body.includeEmojis);

      if (!personName) {
        res.status(400).json({ error: "Person name is required to generate a wish." });
        return;
      }

      const occasion = eventType === "Custom" && customLabel ? customLabel : eventType;

      const lengthGuidance =
        length === "1–2 line text" || length === "1-2 line text"
          ? "Keep each wish concise: 1 to 2 punchy sentences suitable for a quick text message."
          : length === "Long note"
            ? "Write each wish as a warm, thoughtful card-length note of 4 to 6 sentences."
            : "Write each wish as a balanced medium message of 2 to 4 sentences.";

      const emojiGuidance = includeEmojis
        ? "Include 1 to 3 tasteful, celebration-appropriate emojis naturally placed in each wish."
        : "Do NOT include any emojis anywhere in the text.";

      const systemInstruction = [
        "You are an expert personal greeting writer who crafts warm, authentic, non-cliché celebration wishes.",
        "Always output exactly 3 genuinely distinct variations (different openings, angles, and phrasing) inside JSON.",
        "Use the person's personal hobbies, interests, or notes subtly and naturally when provided—never list them robotically.",
        "Never include placeholder brackets like [Your Name] or {name}; write ready-to-send messages.",
        lengthGuidance,
        emojiGuidance,
      ].join(" ");

      const prompt = [
        `Write 3 distinct ${occasion} wish variations for ${personName}.`,
        `Relationship to sender: ${relationship}.`,
        milestoneText ? `Milestone: ${milestoneText}.` : "",
        hobbiesOrNotes ? `Personal notes & interests to weave in naturally: ${hobbiesOrNotes}.` : "",
        `Tone: ${tone}.`,
        `Language / Style: ${languageStyle}.`,
      ]
        .filter(Boolean)
        .join("\n");

      const result = await generateWithRetry(prompt, systemInstruction);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate wishes.";
      console.error("Error in /api/wishes/generate:", error);

      if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(403).json({
          error:
            "Gemini API key is missing or invalid. Please verify GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        res.status(429).json({
          error:
            "Gemini API rate limit reached. Please wait a moment and try again, or use a saved template.",
        });
        return;
      }

      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
