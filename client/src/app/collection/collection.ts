import { window } from '../../main';
import axios from "axios";
import { serverUri } from "../ipc/main";
import { BeatmapHashMap } from "../../models/api";
import { beatmapIds, getLazerCollectionHashes, loadBeatmaps } from "../beatmaps";

export const addCollection = async (hashes: string[], name: string) => {
  window?.webContents.send("error", "Auto-creating collections is not supported on osu!lazer.");
};

export const checkCollections = async () => {
  const collectionMapHashes = await getLazerCollectionHashes();

  const data = (await axios.get<BeatmapHashMap>(`${serverUri}/v2/hashMap`)).data;
  const serverHashes = new Map<string, [number, number]>(Object.entries(data));
  const missing: number[] = [];
  let totalSize = 0;
  await loadBeatmaps();

  const ownedSetIds = new Set(beatmapIds);

  collectionMapHashes.forEach(hash => {
    const entry = serverHashes.get(hash);
    if (entry) {
      const setId = entry[0];
      const size = entry[1];

      if (setId && !ownedSetIds.has(setId)) {
        ownedSetIds.add(setId);
        missing.push(setId);
        totalSize += size;
      }
    }
  });

  return { ids: missing, totalSize, beatmapSetCount: missing.length };
};
