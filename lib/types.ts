export type CastMember = {
  modelId: number;
  modelVersionId: number;
  name: string;
  displayName: string;
  creator: string;
  previewImageUrl: string;
  modelPageUrl: string;
  nsfw: boolean;
};

export type CastSlot = "A" | "B";

export type SceneCast = {
  A: CastMember | null;
  B: CastMember | null;
};

export type DialogueLine = {
  speaker: CastSlot;
  text: string;
};
