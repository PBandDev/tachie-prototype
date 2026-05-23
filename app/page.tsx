import { fetchModelById } from "@/lib/civitai";
import { StageClient } from "@/components/StageClient";
import type { CastMember } from "@/lib/types";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(v: string | string[] | undefined): string | null {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v[0] ?? null;
  return null;
}

async function hydrate(idParam: string | null): Promise<CastMember | null> {
  if (!idParam) return null;
  const n = Number.parseInt(idParam, 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  try {
    return await fetchModelById(n);
  } catch {
    return null;
  }
}

export default async function HomePage({ searchParams }: PageProps): Promise<React.ReactElement> {
  const params = await searchParams;
  const [initialA, initialB] = await Promise.all([
    hydrate(firstParam(params.a)),
    hydrate(firstParam(params.b)),
  ]);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Tachie<span className="text-[var(--color-accent)]">.</span>
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-white/60">
            Cast any character on Civitai. One scene plays — then{" "}
            <span className="font-semibold text-[var(--color-accent)]">Recast</span>{" "}
            swaps an actor and the same scene runs with a different LoRA.
          </p>
        </div>
        <a
          href="https://github.com/PBandDev/tachie-prototype"
          target="_blank"
          rel="noreferrer noopener"
          className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-white/60 transition hover:border-[var(--color-accent)] hover:text-white sm:block"
        >
          GitHub ↗
        </a>
      </header>

      <StageClient initialA={initialA} initialB={initialB} />

      <footer className="mt-auto pt-4 text-[11px] text-white/30">
        <p>
          Prototype for the Civitai Apps Launch Partner application. Sprites are LoRA preview
          images from Civitai; full orchestrator image gen lands in v1. Dialogue streams via
          Civitai orchestrator chat completion when{" "}
          <code className="text-white/50">CIVITAI_API_KEY</code> is set, otherwise a hardcoded
          scene script is fake-streamed.
        </p>
      </footer>
    </main>
  );
}
