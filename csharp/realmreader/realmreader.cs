using Realms;
using osu.Game.Beatmaps;
using osu.Game.Collections;
using System.IO;
using System;
using System.Linq;

var path = Path.GetFullPath(args[0]);
var mode = args.Length > 1 ? args[1] : "sets";

ulong sv = 51;
while (true)
{
    var config = new RealmConfiguration(path)
    {
        SchemaVersion = sv
    };
    try
    {
        var realm = Realm.GetInstance(config);

        if (mode == "collections")
        {
            var cols = realm.All<BeatmapCollection>().AsEnumerable();
            foreach (var col in cols)
            {
                foreach (var hash in col.BeatmapMD5Hashes)
                {
                    Console.Write(hash + " ");
                }
            }
        }
        else
        {
            var bms = realm.All<BeatmapSetInfo>().AsEnumerable();
            foreach (var bm in bms)
            {
                Console.Write(bm.OnlineID + " ");
            }
        }
        break;
    }
    catch
    {
        sv++;
    }
}
