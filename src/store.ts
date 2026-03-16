import fs from "fs";
import path from "path";
import { config } from "./config";
import { logger } from "./logger";

interface SeenData {
  communityIds: string[];
  lastScan: string;
}

function ensureDataDir(): void {
  const dir = path.dirname(config.seenDataFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function load(): SeenData {
  try {
    if (fs.existsSync(config.seenDataFile)) {
      const raw = fs.readFileSync(config.seenDataFile, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err: any) {
    logger.warn(`Could not load seen data: ${err.message}`);
  }
  return { communityIds: [], lastScan: "" };
}

function save(data: SeenData): void {
  ensureDataDir();
  fs.writeFileSync(config.seenDataFile, JSON.stringify(data, null, 2));
}

export function isCommunitySeen(communityId: string): boolean {
  const data = load();
  return data.communityIds.includes(communityId);
}

export function markCommunitySeen(communityId: string): void {
  const data = load();
  if (!data.communityIds.includes(communityId)) {
    data.communityIds.push(communityId);
    data.lastScan = new Date().toISOString();
    save(data);
  }
}

export function getLastScanTime(): string | null {
  const data = load();
  return data.lastScan || null;
}
