"use client";

import type { CastMember, CastSlot } from "@/lib/types";

type Props = {
  castA: CastMember | null;
  castB: CastMember | null;
  onPick: (slot: CastSlot) => void;
  onPlay: () => void;
  onRecast: (slot: CastSlot) => void;
  canPlay: boolean;
  isStreaming: boolean;
  hasPlayed: boolean;
};

export function CastTray({
  castA,
  castB,
  onPick,
  onPlay,
  onRecast,
  canPlay,
  isStreaming,
  hasPlayed,
}: Props): React.ReactElement {
  return (
    <div className="flex flex-wrap items-stretch gap-3">
      <Slot slot="A" member={castA} onPick={() => onPick("A")} onRecast={() => onRecast("A")} hasPlayed={hasPlayed} />
      <Slot slot="B" member={castB} onPick={() => onPick("B")} onRecast={() => onRecast("B")} hasPlayed={hasPlayed} />

      <div className="ml-auto flex items-center gap-2">
        {hasPlayed ? (
          <div className="text-right text-[11px] text-white/50">
            <div>Recast = same scene,</div>
            <div>new actor.</div>
          </div>
        ) : null}
        <button
          onClick={onPlay}
          disabled={!canPlay || isStreaming}
          className="rounded-xl bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-black shadow-lg shadow-[var(--color-accent)]/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none"
        >
          {isStreaming ? "Playing…" : hasPlayed ? "Replay scene" : "Play scene"}
        </button>
      </div>
    </div>
  );
}

function Slot({
  slot,
  member,
  onPick,
  onRecast,
  hasPlayed,
}: {
  slot: CastSlot;
  member: CastMember | null;
  onPick: () => void;
  onRecast: () => void;
  hasPlayed: boolean;
}): React.ReactElement {
  if (!member) {
    return (
      <button
        onClick={onPick}
        className="flex h-20 w-[260px] items-center gap-3 rounded-xl border-2 border-dashed border-white/15 px-3 text-left transition hover:border-[var(--color-accent)] hover:bg-white/[0.02]"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-white/5 text-lg font-bold text-white/40">
          {slot}
        </div>
        <div className="text-sm text-white/50">
          <div className="font-medium text-white/70">Cast slot {slot}</div>
          <div className="text-xs">Pick a character LoRA</div>
        </div>
      </button>
    );
  }
  return (
    <div className="flex h-20 w-[260px] items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-black/40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={member.previewImageUrl} alt={member.name} className="h-full w-full object-cover" />
        <div className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-accent)]">
          {slot}
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="truncate text-sm font-semibold text-white">{member.name}</div>
        <div className="truncate text-[11px] text-white/40">@{member.creator}</div>
      </div>
      <button
        onClick={hasPlayed ? onRecast : onPick}
        className="rounded-lg border border-white/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/70 transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      >
        {hasPlayed ? "Recast" : "Swap"}
      </button>
    </div>
  );
}
