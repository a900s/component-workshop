import catalogJson from "./catalog.json";
import type { Catalog, Mission } from "./types";

const catalog = catalogJson as unknown as Catalog;

export function getCatalog(): Catalog {
  return catalog;
}

export function listMissions(): Mission[] {
  return [...catalog.missions].sort((a, b) => a.order - b.order);
}

export function getMission(id: string): Mission | undefined {
  return catalog.missions.find((m) => m.id === id);
}

export function publicAssetPath(asset: string): string {
  const file = asset.split("/").pop() || asset;
  return `/components/${file}`;
}

export function passScore(): number {
  return catalog.scoring.passScore;
}

export function maxScore(): number {
  return catalog.scoring.maxScore;
}
