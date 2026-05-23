"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CastPicker } from "./CastPicker";
import { CastTray } from "./CastTray";
import { SceneStage } from "./SceneStage";
import type { CastMember, CastSlot, DialogueLine } from "@/lib/types";
import { PREMISE } from "@/lib/sceneScript";

type Props = {
  initialA: CastMember | null;
  initialB: CastMember | null;
};

type SsePart =
  | { type: "line"; speaker: CastSlot; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

function isSsePart(v: unknown): v is SsePart {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  if (o.type === "line") return (o.speaker === "A" || o.speaker === "B") && typeof o.text === "string";
  if (o.type === "done") return true;
  if (o.type === "error") return typeof o.message === "string";
  return false;
}

export function StageClient({ initialA, initialB }: Props): React.ReactElement {
  const [castA, setCastA] = useState<CastMember | null>(initialA);
  const [castB, setCastB] = useState<CastMember | null>(initialB);
  const [picker, setPicker] = useState<{ slot: CastSlot } | null>(null);
  const [lines, setLines] = useState<DialogueLine[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [spriteKeyA, setSpriteKeyA] = useState(0);
  const [spriteKeyB, setSpriteKeyB] = useState(0);
  const [lastRecastSlot, setLastRecastSlot] = useState<CastSlot | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (castA) params.set("a", String(castA.modelId));
    if (castB) params.set("b", String(castB.modelId));
    const qs = params.toString();
    const url = qs.length > 0 ? `/?${qs}` : "/";
    window.history.replaceState(null, "", url);
  }, [castA, castB]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (advanceTimerRef.current) clearInterval(advanceTimerRef.current);
    },
    [],
  );

  const playScene = useCallback(
    async (a: CastMember, b: CastMember): Promise<void> => {
      abortRef.current?.abort();
      if (advanceTimerRef.current) clearInterval(advanceTimerRef.current);

      const ctl = new AbortController();
      abortRef.current = ctl;
      setLines([]);
      setActiveIndex(-1);
      setIsStreaming(true);
      setHasPlayed(true);

      let collected: DialogueLine[] = [];
      try {
        const res = await fetch("/api/scene", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nameA: a.displayName, nameB: b.displayName }),
          signal: ctl.signal,
        });
        if (!res.ok || !res.body) throw new Error(`scene failed: ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let nl = buffer.indexOf("\n\n");
          while (nl !== -1) {
            const raw = buffer.slice(0, nl);
            buffer = buffer.slice(nl + 2);
            const dataLine = raw.split("\n").find((l) => l.startsWith("data:"));
            if (dataLine) {
              const payload = dataLine.slice(5).trim();
              try {
                const parsed: unknown = JSON.parse(payload);
                if (isSsePart(parsed)) {
                  if (parsed.type === "line") {
                    const last = collected[collected.length - 1];
                    if (last && last.speaker === parsed.speaker && parsed.text.startsWith(last.text)) {
                      collected = [
                        ...collected.slice(0, -1),
                        { speaker: parsed.speaker, text: parsed.text },
                      ];
                    } else {
                      collected = [...collected, { speaker: parsed.speaker, text: parsed.text }];
                    }
                    setLines(collected);
                    setActiveIndex((idx) => (idx < 0 ? 0 : idx));
                  }
                }
              } catch {
                // ignore malformed chunk
              }
            }
            nl = buffer.indexOf("\n\n");
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // fail-soft; UI shows whatever streamed
      } finally {
        setIsStreaming(false);
        const total = collected.length;
        if (total > 0) {
          let i = 1;
          advanceTimerRef.current = setInterval(() => {
            if (i >= total) {
              if (advanceTimerRef.current) clearInterval(advanceTimerRef.current);
              return;
            }
            setActiveIndex(i);
            i++;
          }, 2400);
        }
      }
    },
    [],
  );

  const handlePick = useCallback(
    (member: CastMember, slot: CastSlot) => {
      setPicker(null);
      if (slot === "A") {
        setCastA(member);
        setSpriteKeyA((k) => k + 1);
      } else {
        setCastB(member);
        setSpriteKeyB((k) => k + 1);
      }
      const nextA = slot === "A" ? member : castA;
      const nextB = slot === "B" ? member : castB;
      if (hasPlayed && nextA && nextB) {
        setLastRecastSlot(slot);
        void playScene(nextA, nextB);
      }
    },
    [castA, castB, hasPlayed, playScene],
  );

  const onPlay = useCallback(() => {
    if (castA && castB) {
      setLastRecastSlot(null);
      void playScene(castA, castB);
    }
  }, [castA, castB, playScene]);

  const onAdvance = useCallback(() => {
    setActiveIndex((idx) => Math.min(lines.length - 1, idx + 1));
  }, [lines.length]);

  const canPlay = castA !== null && castB !== null;

  return (
    <div className="flex flex-col gap-4">
      <SceneStage
        castA={castA}
        castB={castB}
        premise={PREMISE}
        lines={lines}
        activeIndex={activeIndex}
        isStreaming={isStreaming}
        spriteKeyA={spriteKeyA}
        spriteKeyB={spriteKeyB}
      />

      <div className="flex items-center justify-between text-xs text-white/40">
        <div>
          {lastRecastSlot
            ? `Recast: slot ${lastRecastSlot} swapped. Same scene, new actor.`
            : hasPlayed
              ? "Hit Recast on a slot to swap an actor and rerun this scene."
              : null}
        </div>
        <button
          onClick={onAdvance}
          disabled={!hasPlayed || activeIndex >= lines.length - 1}
          className="rounded-md border border-white/10 px-2 py-1 text-[11px] uppercase tracking-wider text-white/60 transition hover:border-[var(--color-accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          Next ▸
        </button>
      </div>

      <CastTray
        castA={castA}
        castB={castB}
        onPick={(slot) => setPicker({ slot })}
        onRecast={(slot) => setPicker({ slot })}
        onPlay={onPlay}
        canPlay={canPlay}
        isStreaming={isStreaming}
        hasPlayed={hasPlayed}
      />

      <CastPicker
        open={picker !== null}
        slot={picker?.slot ?? "A"}
        excludeModelId={
          picker?.slot === "A" ? (castB?.modelId ?? null) : (castA?.modelId ?? null)
        }
        onPick={handlePick}
        onClose={() => setPicker(null)}
      />
    </div>
  );
}
