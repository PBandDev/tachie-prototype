"use client";

import { useEffect, useRef } from "react";
import type { CastMember, DialogueLine } from "@/lib/types";

type Props = {
  castA: CastMember | null;
  castB: CastMember | null;
  premise: string;
  lines: DialogueLine[];
  activeIndex: number;
  isStreaming: boolean;
  spriteKeyA: number;
  spriteKeyB: number;
};

export function SceneStage({
  castA,
  castB,
  premise,
  lines,
  activeIndex,
  isStreaming,
  spriteKeyA,
  spriteKeyB,
}: Props): React.ReactElement {
  const dialogueRef = useRef<HTMLDivElement | null>(null);
  const activeLine = activeIndex >= 0 && activeIndex < lines.length ? lines[activeIndex] : null;

  useEffect(() => {
    dialogueRef.current?.scrollTo({ top: dialogueRef.current.scrollHeight, behavior: "smooth" });
  }, [activeIndex, activeLine?.text]);

  return (
    <div className="scene-bg relative flex h-[68vh] min-h-[460px] w-full overflow-hidden rounded-2xl border border-white/10">
      <div className="absolute left-4 top-4 z-10 max-w-md rounded-lg bg-black/40 px-3 py-2 text-xs text-white/70 backdrop-blur-sm">
        {premise}
      </div>

      <div className="absolute inset-0 flex items-end justify-between px-[6%] pb-[18%]">
        <Sprite
          member={castA}
          spriteKey={spriteKeyA}
          side="left"
          dim={activeLine?.speaker === "B"}
        />
        <Sprite
          member={castB}
          spriteKey={spriteKeyB}
          side="right"
          dim={activeLine?.speaker === "A"}
        />
      </div>

      <div className="dialogue-box absolute inset-x-0 bottom-0 z-10 min-h-[140px] p-5">
        {activeLine ? (
          <div ref={dialogueRef} className="mx-auto max-w-3xl">
            <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-accent)]">
              {activeLine.speaker === "A"
                ? (castA?.displayName ?? "Cast A")
                : (castB?.displayName ?? "Cast B")}
            </div>
            <div className="font-vn text-lg leading-relaxed text-white">
              {activeLine.text}
              {isStreaming && activeIndex === lines.length - 1 ? (
                <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-white/80 align-middle" />
              ) : null}
            </div>
            <div className="mt-3 text-[11px] text-white/40">
              Line {activeIndex + 1} of {lines.length || "…"}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl font-vn text-base italic text-white/40">
            Fill both cast slots and press Play to begin the scene.
          </div>
        )}
      </div>
    </div>
  );
}

function Sprite({
  member,
  spriteKey,
  side,
  dim,
}: {
  member: CastMember | null;
  spriteKey: number;
  side: "left" | "right";
  dim: boolean;
}): React.ReactElement {
  if (!member) {
    return (
      <div
        className={`flex h-[70%] w-[28%] min-w-[140px] items-center justify-center rounded-xl border-2 border-dashed border-white/15 text-xs uppercase tracking-widest text-white/30 ${side === "right" ? "ml-auto" : ""}`}
      >
        empty slot
      </div>
    );
  }
  return (
    <div
      key={spriteKey}
      className={`sprite-in relative h-[88%] w-[34%] min-w-[180px] overflow-hidden rounded-xl shadow-2xl transition-all duration-300 ${side === "right" ? "ml-auto" : ""} ${dim ? "scale-[0.97] brightness-[0.55] saturate-50" : "scale-100 brightness-100"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={member.previewImageUrl}
        alt={member.name}
        className="h-full w-full object-cover object-top"
      />
      <a
        href={member.modelPageUrl}
        target="_blank"
        rel="noreferrer noopener"
        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 to-transparent p-3 text-[11px] text-white/80 transition hover:text-white"
      >
        <div className="font-semibold">{member.name}</div>
        <div className="text-[10px] text-white/50">@{member.creator} · Civitai ↗</div>
      </a>
    </div>
  );
}
