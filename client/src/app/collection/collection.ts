import { window } from '../../main';
import axios from "axios";
import { beatmapIds, getLazerCollectionHashes, loadBeatmaps } from "../beatmaps";

export const addCollection = async (hashes: string[], name: string) => {
  window?.webContents.send("error", "Auto-creating collections is not supported on osu!lazer.");
};

const lookupBeatmapSetId = async (hash: string): Promise<number | null> => {
  const headers = { "User-Agent": "Lazer-Beatmap-Downloader/2.2.1" };
  const hinaiUrl = "https://" + "mirror.hinamizawa.ai/v3/osu/beatmaps/md5/" + hash;
  const catboyUrl = "https://" + "catboy.best/api/v2/md5/" + hash;

  try {
    const res = await axios.get(hinaiUrl, { headers, timeout: 8000 });
    const setId = res.data?.beatmapset_id ?? res.data?.beatmapset?.id;
    if (setId) return Number(setId);
  } catch {}

  try {
    const res = await axios.get(catboyUrl, { headers, timeout: 8000 });
    const setId = res.data?.beatmapset_id ?? res.data?.beatmapset?.id;
    if (setId) return Number(setId);
  } catch {}

  return null;
};

export const checkCollections = async () => {
  try {
    const collectionMapHashes = await getLazerCollectionHashes();
    await loadBeatmaps();

    const ownedSetIds = new Set(beatmapIds);
    const missing: number[] = [];
    const batchSize = 15;

    for (let i = 0; i < collectionMapHashes.length; i += batchSize) {
      const batch = collectionMapHashes.slice(i, i + batchSize);
      const results = await Promise.all(batch.map(hash => lookupBeatmapSetId(hash)));
      for (const setId of results) {
        if (setId && !ownedSetIds.has(setId)) {
          ownedSetIds.add(setId);
          missing.push(setId);
        }
      }
    }

    const totalSize = missing.length * 15 * 1024 * 1024;
    return { ids: missing, totalSize, beatmapSetCount: missing.length };
  } catch (err) {
    console.error("Failed to check collections:", err);
    return { ids: [], totalSize: 0, beatmapSetCount: 0 };
  }
};
