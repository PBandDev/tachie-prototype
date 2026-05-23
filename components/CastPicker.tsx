"use client";

import { useEffect, useRef, useState } from "react";
import type { CastMember, CastSlot } from "@/lib/types";

type Props = {
  open: boolean;
  slot: CastSlot;
  excludeModelId: number | null;
  onPick: (member: CastMember, slot: CastSlot) => void;
  onClose: () => void;
};

type SearchResponse = { items?: CastMember[]; error?: string };

export function CastPicker({ open, slot, excludeModelId, onPick, onClose }: Props): React.ReactElement | null {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CastMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nsfw, setNsfw] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    abortRef.current?.abort();
    const ctl = new AbortController();
    abortRef.current = ctl;
    setLoading(true);
    setError(null);
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (query.trim().length > 0) params.set("q", query.trim());
        if (nsfw) params.set("nsfw", "1");
        const res = await fetch(`/api/loras?${params.toString()}`, { signal: ctl.signal });
        const data: SearchResponse = await res.json();
        if (data.error) setError(data.error);
        setItems(data.items ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "search failed");
      } finally {
        setLoading(false);
      }
    }, 260);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [open, query, nsfw]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12121b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 p-4">
          <div className="text-sm font-semibold text-white/80">
            Cast slot <span className="text-[var(--color-accent)]">{slot}</span>
          </div>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search character LoRAs on Civitai…"
            className="flex-1 rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-sm text-white outline-none focus:border-[var(--color-accent)]"
          />
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input
              type="checkbox"
              checked={nsfw}
              onChange={(e) => setNsfw(e.target.checked)}
              className="accent-[var(--color-accent)]"
            />
            18+
          </label>
          <button
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-xs text-white/60 hover:bg-white/5 hover:text-white"
          >
            Esc
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading && items.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-white/5" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-sm text-white/50">No LoRAs found.</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {items.map((m) => {
                const dimmed = excludeModelId === m.modelId;
                return (
                  <button
                    key={m.modelId}
                    disabled={dimmed}
                    onClick={() => onPick(m, slot)}
                    className={`group relative overflow-hidden rounded-lg border border-white/10 bg-black/40 text-left transition hover:border-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-30 ${dimmed ? "" : "hover:scale-[1.02]"}`}
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.previewImageUrl}
                        alt={m.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2">
                      <div className="truncate text-xs font-medium text-white">{m.name}</div>
                      <div className="truncate text-[10px] text-white/40">@{m.creator}</div>
                    </div>
                    {dimmed && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] uppercase tracking-wider text-white/70">
                        already cast
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
