import fs from "fs";
import { getSongsFolder } from "./settings";
import path from "path";
import { window } from "../main";
import { execFileSync } from "child_process";
import { app } from "electron";

export let beatmapIds: Set<number> = new Set();
export let realmBeatmapIds: Set<number> = new Set();
export const markBeatmapDownloaded = (id: number) => { beatmapIds.add(id); };
let lastRealmPath = "";
let lastRealmMtime = 0;

const realmreader =
  process.platform === "win32"
    ? path.join("bin", "realmreader.exe")
    : path.join("bin", "realmreader");

const rrpath = app.isPackaged
  ? path.join(process.resourcesPath, realmreader)
  : path.join(__dirname, "../..", realmreader);

const getRealmFilePath = (clientpath: string): string | null => {
  const newerPath = path.join(clientpath, "client_newer_version.realm");
  const defaultPath = path.join(clientpath, "client.realm");

  const hasNewer = fs.existsSync(newerPath);
  const hasDefault = fs.existsSync(defaultPath);

  if (hasNewer && hasDefault) {
    return fs.statSync(newerPath).mtimeMs >= fs.statSync(defaultPath).mtimeMs
      ? newerPath
      : defaultPath;
  }
  if (hasNewer) return newerPath;
  if (hasDefault) return defaultPath;

  return null;
};

const run = (realmPath: string, mode: "sets" | "collections" | "hashes" = "sets"): string[] => {
  const stdout = execFileSync(rrpath, [realmPath, mode], {
    encoding: "utf-8",
    maxBuffer: 1024 * 1024 * 50,
  });
  return stdout.trim().split(/\s+/).filter(Boolean);
};

export const getLazerOwnedHashes = async (): Promise<Set<string>> => {
  const clientpath = await getSongsFolder();
  const realmPath = getRealmFilePath(clientpath);
  if (!realmPath) return new Set();
  const hashes = run(realmPath, "hashes");
  return new Set(hashes.map(h => h.trim().toLowerCase()));
};

export const getLazerCollectionHashes = async (): Promise<Set<string>> => {
  const clientpath = await getSongsFolder();
  const realmPath = getRealmFilePath(clientpath);
  if (!realmPath) return new Set();

  const hashes = run(realmPath, "collections");
  return new Set(hashes);
};

export const loadBeatmaps = async () => {
  const clientpath = await getSongsFolder();
  const realmPath = getRealmFilePath(clientpath);

  if (!realmPath) {
    beatmapIds = new Set();
    realmBeatmapIds = new Set();
    window?.webContents.send("beatmap-count", 0);
    window?.webContents.send("beatmap-scan-complete");
    return;
  }

  const mtime = fs.statSync(realmPath).mtimeMs;
  if (realmPath === lastRealmPath && mtime === lastRealmMtime && realmBeatmapIds.size > 0) {
    window?.webContents.send("beatmap-count", realmBeatmapIds.size);
    return;
  }
  lastRealmPath = realmPath;
  lastRealmMtime = mtime;
  const rawIds = run(realmPath, "sets");
  const ids: number[] = [];
  for (const id of rawIds) {
    if (Number(id) > 0) ids.push(Number(id));
  }

  realmBeatmapIds = new Set(ids);
  for (const id of ids) beatmapIds.add(id);
  window?.webContents.send("beatmap-count", realmBeatmapIds.size);
  window?.webContents.send("beatmap-scan-complete");
};
