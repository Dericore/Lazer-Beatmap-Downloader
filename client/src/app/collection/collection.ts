import { window } from "../../main";
import axios from "axios";
import { beatmapIds, getLazerCollectionHashes, getLazerOwnedHashes, loadBeatmaps } from "../beatmaps";
import { serverUri } from "../ipc/main";
import { clientId } from "../download/settings";

let cancelRequested = false;
let isScanning = false;
let lastProgress = { processed: 0, total: 0, percent: 0, found: 0, status: "Idle" };
let lastResult: { ids: number[]; totalSize: number; beatmapSetCount: number } | null = null;

export const cancelCheckCollections = () => { cancelRequested = true; };
export const getCollectionScanStatus = () => ({ isScanning, progress: lastProgress, result: lastResult });
export const addCollection = async (hashes: string[], name: string) => { window?.webContents.send("error", "Auto-creating collections is not supported on osu!lazer."); };

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const extractSetId = (d: any): number | null => { if (!d) return null; const it = Array.isArray(d) ? d[0] : d; if (!it) return null; const id = it.beatmapset_id ?? it.beatmapset?.id ?? it.SetID ?? it.set_id ?? it.id; return id && Number(id) > 0 ? Number(id) : null; };

const queryBulkNzbasic = async (hashes: string[]) => {
  const resolved = new Set<string>();
  try {
    const node = { id: "root", group: { connector: { type: "OR", not: [] }, children: hashes.map((h, i) => ({ id: String(i + 1), rule: { type: "TEXT", value: h, operator: "=", field: "Hash" } })) } };
    const res = await axios.post(serverUri + "/v2/filter", { node, clientId }, { timeout: 15000 });
    const setIds: number[] = Array.isArray(res.data?.SetIds) ? res.data.SetIds.map(Number) : [];
    const sizeMap: Record<string, number> = res.data?.SizeMap ?? {};
    if (Array.isArray(res.data?.Hashes)) for (const h of res.data.Hashes) resolved.add(String(h).toLowerCase());
    return { setIds, sizeMap, resolved };
  } catch {
    return { setIds: [], sizeMap: {}, resolved };
  }
};

const queryMirror = async (url: string, headers: Record<string, string>): Promise<number> => {
  for (let a = 0; a < 2; a++) {
    try {
      const res = await axios.get(url, { headers, timeout: 3000 });
      const id = extractSetId(res.data);
      if (id) return id;
      throw new Error("nf");
    } catch (e: any) {
      if (e?.response?.status === 429 && a === 0) { await sleep(1000); continue; }
      throw e;
    }
  }
  throw new Error("fail");
};

const firstResolved = (ps: Promise<number>[]): Promise<number | null> => new Promise(res => {
  let rej = 0;
  if (!ps.length) return res(null);
  for (const p of ps) p.then(v => res(v)).catch(() => { rej++; if (rej === ps.length) res(null); });
});
const lookupBeatmapSetId = async (hash: string): Promise<number | null> => {
  const h = hash.trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(h)) return null;
  const headers = { "User-Agent": "Lazer-Beatmap-Downloader/2.3.18" };
  const u1 = ["https://catboy.best/api/v2/md5/" + h, "https://osu.direct/api/v2/md5/" + h];
  const hit = await firstResolved(u1.map(u => queryMirror(u, headers)));
  if (hit) return hit;
  const u2 = ["https://nerinyan.moe/search?md5=" + h, "https://nekoha.moe/api4/md5/" + h];
  return await firstResolved(u2.map(u => queryMirror(u, headers)));
};

const emitPct = (percent: number, processed: number, total: number, found: number, status: string) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  lastProgress = { processed, total, percent: clamped, found, status };
  window?.webContents.send("collection-progress", lastProgress);
};

export const checkCollections = async () => {
  if (isScanning) return lastResult ?? { ids: [], totalSize: 0, beatmapSetCount: 0 };
  isScanning = true;
  cancelRequested = false;
  lastResult = null;
  try {
    emitPct(2, 0, 0, 0, "Reading osu!lazer Realm database...");
    const hs = await getLazerCollectionHashes();
    const ownedHashes = await getLazerOwnedHashes();
    const allCol = Array.from(hs).map(h => h.trim().toLowerCase()).filter(h => /^[a-f0-9]{32}$/.test(h));
    if (!allCol.length) {
      window?.webContents.send("error", "No collection beatmap hashes were found.");
      return { ids: [], totalSize: 0, beatmapSetCount: 0 };
    }
    const arr = allCol.filter(h => !ownedHashes.has(h));
    emitPct(5, 0, arr.length, 0, "Found " + arr.length.toLocaleString() + " unowned hashes (out of " + allCol.length.toLocaleString() + " in collections)...");
    if (!arr.length) {
      lastResult = { ids: [], totalSize: 0, beatmapSetCount: 0 };
      emitPct(100, 0, 0, 0, "All collection beatmaps are already installed!");
      window?.webContents.send("collection-complete", lastResult);
      return lastResult;
    }
    await loadBeatmaps();
    const owned = new Set(beatmapIds);
    const missing: number[] = [];
    let totalSize = 0;
    const unresolved: string[] = [];
    const bulkSize = 200;
    for (let i = 0; i < arr.length; i += bulkSize) {
      if (cancelRequested) break;
      const chunk = arr.slice(i, i + bulkSize);
      const { setIds, sizeMap, resolved } = await queryBulkNzbasic(chunk);
      for (const id of setIds) {
        if (id > 0 && !owned.has(id)) {
          owned.add(id);
          missing.push(id);
          totalSize += Number(sizeMap[String(id)] ?? 15 * 1024 * 1024);
        }
      }
      if (resolved.size > 0) {
        for (const h of chunk) if (!resolved.has(h)) unresolved.push(h);
      } else if (setIds.length === 0) {
        unresolved.push(...chunk);
      }
      const proc = Math.min(i + chunk.length, arr.length);
      const pct = 5 + (proc / arr.length) * 50;
      emitPct(pct, proc, arr.length, missing.length, "Scanning main database (" + proc.toLocaleString() + " / " + arr.length.toLocaleString() + " unowned hashes)...");
    }
    if (!cancelRequested && unresolved.length > 0) {
      const bs = 100;
      for (let i = 0; i < unresolved.length; i += bs) {
        if (cancelRequested) break;
        const batch = unresolved.slice(i, i + bs);
        const res = await Promise.all(batch.map(h => lookupBeatmapSetId(h)));
        for (const id of res) {
          if (id && !owned.has(id)) {
            owned.add(id);
            missing.push(id);
            totalSize += 15 * 1024 * 1024;
          }
        }
        const proc = Math.min(i + batch.length, unresolved.length);
        const pct = 55 + (proc / unresolved.length) * 45;
        emitPct(pct, proc, unresolved.length, missing.length, "Scanning mirrors (" + proc.toLocaleString() + " / " + unresolved.length.toLocaleString() + " remaining)...");
      }
    }
    emitPct(100, arr.length, arr.length, missing.length, "Scan complete!");
    lastResult = { ids: missing, totalSize, beatmapSetCount: missing.length };
    window?.webContents.send("collection-complete", lastResult);
    return lastResult;
  } catch (err) {
    console.error(err);
    window?.webContents.send("error", "Failed to read osu!lazer collections.");
    return { ids: [], totalSize: 0, beatmapSetCount: 0 };
  } finally {
    isScanning = false;
  }
};