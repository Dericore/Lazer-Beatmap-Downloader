import { window } from '../../main';
import axios from "axios";
import { beatmapIds, getLazerCollectionHashes, loadBeatmaps } from "../beatmaps";

export const addCollection = async (hashes: string[], name: string) => {
  window?.webContents.send("error", "Auto-creating collections is not supported on osu!lazer.");
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const extractSetId = (data: any): number | null => {
  if (!data) return null;
  const item = Array.isArray(data) ? data[0] : data;
  if (!item) return null;
  const setId =
    item.beatmapset_id ??
    item.beatmapset?.id ??
    item.SetID ??
    item.set_id ??
    item.id;
  return setId && Number(setId) > 0 ? Number(setId) : null;
};

const lookupBeatmapSetId = async (hash: string, slot: number): Promise<number | null> => {
  const cleanHash = hash.trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(cleanHash)) return null;

  const headers = {
    "User-Agent": "Lazer-Beatmap-Downloader/2.3.0 (+https://github.com)"
  };

  const mirrors = [
    "https://" + "mirror.hinamizawa.ai/v3/osu/beatmaps/md5/" + cleanHash,
    "https://" + "catboy.best/api/v2/md5/" + cleanHash,
    "https://" + "osu.direct/api/v2/md5/" + cleanHash,
    "https://" + "api.nerinyan.moe/search?md5=" + cleanHash,
    "https://" + "mirror.nekoha.moe/api4/md5/" + cleanHash,
  ];

  // Rotate primary mirror across workers to spread load and avoid per-mirror rate limits
  const ordered = [
    ...mirrors.slice(slot % mirrors.length),
    ...mirrors.slice(0, slot % mirrors.length),
  ];

  for (const url of ordered) {
    try {
      const res = await axios.get(url, { headers, timeout: 4000 });
      const setId = extractSetId(res.data);
      if (setId) return setId;
    } catch {}
  }

  return null;
};

export const checkCollections = async () => {
  try {
    console.log("[Collections] Reading hashes from osu!lazer Realm...");
    const hashSet = await getLazerCollectionHashes();
    const collectionMapHashes = Array.from(hashSet).filter(h => /^[a-f0-9]{32}$/i.test(h.trim()));
    console.log(`[Collections] Found ${collectionMapHashes.length} unique collection hashes.`);

    if (collectionMapHashes.length === 0) {
      window?.webContents.send("error", "No collection beatmap hashes were found in your osu!lazer database.");
      return { ids: [], totalSize: 0, beatmapSetCount: 0 };
    }

    await loadBeatmaps();
    console.log(`[Collections] Loaded ${beatmapIds.size} owned beatmapsets.`);

    const ownedSetIds = new Set(beatmapIds);
    const missing: number[] = [];
    const batchSize = 30;
    const totalBatches = Math.ceil(collectionMapHashes.length / batchSize);

    for (let i = 0; i < collectionMapHashes.length; i += batchSize) {
      const batchNum = Math.floor(i / batchSize) + 1;
      const batch = collectionMapHashes.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map((hash, idx) => lookupBeatmapSetId(hash, idx))
      );
      for (const setId of results) {
        if (setId && !ownedSetIds.has(setId)) {
          ownedSetIds.add(setId);
          missing.push(setId);
        }
      }
      console.log(`[Collections] Batch ${batchNum}/${totalBatches} complete — ${missing.length} missing sets found so far.`);
      await sleep(120);
    }

    console.log(`[Collections] Done! Total missing beatmapsets: ${missing.length}`);
    const totalSize = missing.length * 15 * 1024 * 1024;
    return { ids: missing, totalSize, beatmapSetCount: missing.length };
  } catch (err) {
    console.error("[Collections] Failed to check collections:", err);
    window?.webContents.send("error", "Failed to read osu!lazer collections. Check your osu! folder path.");
    return { ids: [], totalSize: 0, beatmapSetCount: 0 };
  }
};
