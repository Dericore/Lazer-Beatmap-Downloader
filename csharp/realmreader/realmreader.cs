using Realms;
using osu.Game.Beatmaps;
using osu.Game.Collections;
using System.IO;
using System;
using System.Linq;

var sourcePath = Path.GetFullPath(args[0]);
var mode = args.Length > 1 ? args[1] : "sets";

var tempDir = Path.Combine(Path.GetTempPath(), "lbd-realm-" + Guid.NewGuid().ToString("N"));
Directory.CreateDirectory(tempDir);
var tempPath = Path.Combine(tempDir, Path.GetFileName(sourcePath));

try
{
    using (var src = new FileStream(sourcePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
    using (var dst = new FileStream(tempPath, FileMode.Create, FileAccess.Write, FileShare.None))
    {
        src.CopyTo(dst);
    }

    ulong sv = 40;
    while (sv <= 100)
    {
        var config = new RealmConfiguration(tempPath)
        {
            SchemaVersion = sv,
            IsReadOnly = true
        };
        try
        {
            using var realm = Realm.GetInstance(config);

            if (mode == "hashes")
            {
                var bms = realm.All<BeatmapInfo>().AsEnumerable();
                foreach (var bm in bms)
                {
                    if (!string.IsNullOrEmpty(bm.MD5Hash))
                        Console.Write(bm.MD5Hash + " ");
                }
            }
            else if (mode == "collections")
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
}
finally
{
    try
    {
        if (Directory.Exists(tempDir))
            Directory.Delete(tempDir, true);
    }
    catch { }
}
