import { ORCHESTRATOR_BASE } from "@/lib/civitai";
import { renderScript, PREMISE } from "@/lib/sceneScript";
import type { DialogueLine } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ScenePayload = { nameA: string; nameB: string };

function isScenePayload(v: unknown): v is ScenePayload {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.nameA === "string" && typeof o.nameB === "string";
}

type SsePart = { type: "line"; speaker: "A" | "B"; text: string } | { type: "done" };

function sseEncode(part: SsePart): string {
  return `data: ${JSON.stringify(part)}\n\n`;
}

async function streamFakeScript(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  lines: DialogueLine[],
): Promise<void> {
  for (const line of lines) {
    const words = line.text.split(" ");
    let acc = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (typeof w !== "string") continue;
      acc = acc.length === 0 ? w : `${acc} ${w}`;
      controller.enqueue(
        encoder.encode(sseEncode({ type: "line", speaker: line.speaker, text: acc })),
      );
      await new Promise((r) => setTimeout(r, 55));
    }
    await new Promise((r) => setTimeout(r, 450));
  }
  controller.enqueue(encoder.encode(sseEncode({ type: "done" })));
  controller.close();
}

type ChatChunk = {
  choices?: Array<{ delta?: { content?: string }; finish_reason?: string | null }>;
};

async function streamFromOrchestrator(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  apiKey: string,
  nameA: string,
  nameB: string,
): Promise<void> {
  const systemPrompt = [
    "You are writing a short visual-novel scene as JSON-friendly tagged lines.",
    "Output exactly 6 lines of dialogue. Each line MUST be on its own line and",
    'start with either "A:" or "B:" followed by the spoken text. No narration,',
    "no stage directions, no quotes around the text. Keep each line under 18 words.",
  ].join(" ");
  const userPrompt = [
    `Premise: ${PREMISE}`,
    `Character A's name: ${nameA}.`,
    `Character B's name: ${nameB}.`,
    "Write the scene now.",
  ].join("\n");

  const res = await fetch(`${ORCHESTRATOR_BASE}/v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      stream: true,
      temperature: 0.85,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`orchestrator chat failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let pending = "";
  let currentSpeaker: "A" | "B" | null = null;
  let currentText = "";

  const flushLine = (): void => {
    if (currentSpeaker && currentText.trim().length > 0) {
      controller.enqueue(
        encoder.encode(
          sseEncode({ type: "line", speaker: currentSpeaker, text: currentText.trim() }),
        ),
      );
    }
    currentSpeaker = null;
    currentText = "";
  };

  const ingestToken = (token: string): void => {
    pending += token;
    let nlIdx = pending.indexOf("\n");
    while (nlIdx !== -1) {
      const rawLine = pending.slice(0, nlIdx);
      pending = pending.slice(nlIdx + 1);
      const trimmed = rawLine.trim();
      if (trimmed.length > 0) {
        const tagMatch = /^([AB])\s*:\s*(.*)$/.exec(trimmed);
        if (tagMatch) {
          flushLine();
          const tag = tagMatch[1];
          const rest = tagMatch[2] ?? "";
          currentSpeaker = tag === "A" ? "A" : "B";
          currentText = rest;
          if (currentSpeaker && currentText.length > 0) {
            controller.enqueue(
              encoder.encode(
                sseEncode({ type: "line", speaker: currentSpeaker, text: currentText }),
              ),
            );
          }
        } else if (currentSpeaker) {
          currentText = currentText.length === 0 ? trimmed : `${currentText} ${trimmed}`;
          controller.enqueue(
            encoder.encode(
              sseEncode({ type: "line", speaker: currentSpeaker, text: currentText }),
            ),
          );
        }
      }
      nlIdx = pending.indexOf("\n");
    }
    if (currentSpeaker && pending.length > 0 && !pending.includes(":")) {
      const provisional =
        currentText.length === 0 ? pending : `${currentText} ${pending}`.replace(/\s+/g, " ");
      controller.enqueue(
        encoder.encode(
          sseEncode({ type: "line", speaker: currentSpeaker, text: provisional.trim() }),
        ),
      );
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf("\n");
    while (nl !== -1) {
      const raw = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (raw.startsWith("data:")) {
        const payload = raw.slice(5).trim();
        if (payload === "[DONE]") {
          flushLine();
          controller.enqueue(encoder.encode(sseEncode({ type: "done" })));
          controller.close();
          return;
        }
        try {
          const parsed: ChatChunk = JSON.parse(payload);
          const choice = parsed.choices?.[0];
          const token = choice?.delta?.content;
          if (typeof token === "string" && token.length > 0) {
            ingestToken(token);
          }
        } catch {
          // ignore unparseable line
        }
      }
      nl = buffer.indexOf("\n");
    }
  }

  flushLine();
  controller.enqueue(encoder.encode(sseEncode({ type: "done" })));
  controller.close();
}

export async function POST(req: Request): Promise<Response> {
  const body: unknown = await req.json().catch(() => null);
  if (!isScenePayload(body)) {
    return new Response("bad request", { status: 400 });
  }
  const { nameA, nameB } = body;

  const encoder = new TextEncoder();
  const apiKey = process.env.CIVITAI_API_KEY;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (apiKey && apiKey.length > 0) {
          await streamFromOrchestrator(controller, encoder, apiKey, nameA, nameB);
        } else {
          await streamFakeScript(controller, encoder, renderScript(nameA, nameB));
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "scene failed";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "error", message: msg })}\n\n`),
        );
        try {
          await streamFakeScript(controller, encoder, renderScript(nameA, nameB));
        } catch {
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
