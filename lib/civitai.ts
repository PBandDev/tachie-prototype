import type { CastMember } from "./types";

const SITE_API_BASE = "https://civitai.com/api/v1";
export const ORCHESTRATOR_BASE = "https://orchestration.civitai.com";

type CivitaiImage = { url?: string; nsfwLevel?: number };
type CivitaiModelVersion = { id: number; images?: CivitaiImage[] };
type CivitaiModel = {
  id: number;
  name: string;
  nsfw?: boolean;
  creator?: { username?: string };
  modelVersions?: CivitaiModelVersion[];
};
type CivitaiModelsResponse = { items?: CivitaiModel[] };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

const NAME_SEPARATORS = /\s*[\|\-–—\(（,/:：;]\s*/;

function shortenCharacterName(raw: string): string {
  const head = raw.split(NAME_SEPARATORS)[0] ?? raw;
  const trimmed = head.trim();
  if (trimmed.length === 0) return raw.trim();
  if (trimmed.length <= 32) return trimmed;
  return `${trimmed.slice(0, 31).trimEnd()}…`;
}

function parseModel(raw: unknown): CastMember | null {
  if (!isRecord(raw)) return null;
  const id = raw.id;
  const name = raw.name;
  if (typeof id !== "number" || typeof name !== "string") return null;

  const versions = raw.modelVersions;
  if (!Array.isArray(versions) || versions.length === 0) return null;
  const v0 = versions[0];
  if (!isRecord(v0) || typeof v0.id !== "number") return null;

  const images = v0.images;
  let previewImageUrl = "";
  if (Array.isArray(images)) {
    for (const img of images) {
      if (isRecord(img) && typeof img.url === "string") {
        previewImageUrl = img.url;
        break;
      }
    }
  }
  if (!previewImageUrl) return null;

  const creatorObj = isRecord(raw.creator) ? raw.creator : {};
  const creator =
    typeof creatorObj.username === "string" ? creatorObj.username : "unknown";

  return {
    modelId: id,
    modelVersionId: v0.id,
    name,
    displayName: shortenCharacterName(name),
    creator,
    previewImageUrl,
    modelPageUrl: `https://civitai.com/models/${id}`,
    nsfw: raw.nsfw === true,
  };
}

export async function searchLoras(query: string, nsfw: boolean): Promise<CastMember[]> {
  const params = new URLSearchParams({
    types: "LORA",
    limit: "24",
    sort: "Most Downloaded",
    nsfw: nsfw ? "true" : "false",
  });
  if (query.trim().length > 0) params.set("query", query.trim());

  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.CIVITAI_API_KEY;
  if (key) headers.Authorization = `Bearer ${key}`;

  const res = await fetch(`${SITE_API_BASE}/models?${params.toString()}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Civitai search failed: ${res.status}`);
  }
  const data: unknown = await res.json();
  if (!isRecord(data)) return [];
  const items = (data as CivitaiModelsResponse).items ?? [];
  const out: CastMember[] = [];
  for (const m of items) {
    const parsed = parseModel(m);
    if (parsed) out.push(parsed);
  }
  return out;
}

export async function fetchModelById(modelId: number): Promise<CastMember | null> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.CIVITAI_API_KEY;
  if (key) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${SITE_API_BASE}/models/${modelId}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data: unknown = await res.json();
  return parseModel(data);
}
