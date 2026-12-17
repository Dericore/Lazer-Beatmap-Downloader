export interface ChangeLogItem {
  version: string;
  date: number;
  changes: {
    title: string;
    changes: string[];
  }[]
}

export const changeLog: ChangeLogItem[] = [
  {
    version: "2.3.25",
    date: 1797544970,
    changes: [
      {
        title: "Accurate Realm Beatmap Sets Counter",
        changes: [
          "Separated in-session downloaded .osz tracking from the client.realm beatmapset counter so Beatmap Sets Found only increases when osu!lazer actually imports maps into its database."
        ]
      }
    ]
  },
  {
    version: "2.3.24",
    date: 1797620000,
    changes: [
      {
        title: "Open Failed Beatmaps on Official osu! Web",
        changes: [
          "Added an Open Failed on osu! Web button next to Retry Failed Maps to open broken mirror beatmapsets directly on osu.ppy.sh (up to 10 tabs at a time) for official repackaged downloads."
        ]
      }
    ]
  },
  {
    version: "2.3.23",
    date: 1797610000,
    changes: [
      {
        title: "First-Click Cold-Boot Import for Any Batch Size",
        changes: [
          "Waits for osu!lazer runtime.log initialization before sending the first beatmap batch so even 1-3 maps import on the first click from a cold boot across both SSDs and HDDs."
        ]
      }
    ]
  },
  {
    version: "2.3.22",
    date: 1797600000,
    changes: [
      {
        title: "Fixed Set Iteration in Rollback Watcher",
        changes: [
          "Fixed ES5 Set iteration (Array.from) in the database.log rollback watcher so rejected .osz files reliably move to Failed for Retry Failed Maps."
        ]
      }
    ]
  },
  {
    version: "2.3.21",
    date: 1797590000,
    changes: [
      {
        title: "Complete osu!lazer Rollback Detection",
        changes: [
          "Fixed database.log pattern matching to catch both Could not import and empty .osu archive errors so rejected .osz files automatically move to Failed for Retry Failed Maps."
        ]
      }
    ]
  },
  {
    version: "2.3.20",
    date: 1797580000,
    changes: [
      {
        title: "30-Second Continuous Rollback Polling",
        changes: [
          "Upgraded osu!lazer database.log rollback watcher to poll every 3 seconds for 30 seconds after importing so delayed log flushes always move rejected .osz files into Failed automatically."
        ]
      }
    ]
  },
  {
    version: "2.3.19",
    date: 1797570000,
    changes: [
      {
        title: "Automatic osu!lazer Rollback Detection for Mirror Retry",
        changes: [
          "Monitors osu!lazer database.log after importing and automatically moves any rejected .osz files into Failed so Retry Failed Maps can re-fetch them from alternative mirrors."
        ]
      }
    ]
  },
  {
    version: "2.3.18",
    date: 1797560000,
    changes: [
      {
        title: "Smart Unowned-Hash Filtering and Unified 0%-100% Progress Bar",
        changes: [
          "Subtracts already-installed BeatmapInfo MD5 hashes from client.realm before scanning so the unowned hash count shrinks after every import and skips already-owned maps immediately.",
          "Unified Phase 1 and Phase 2 collection scans into a single continuous 0% to 100% progress bar."
        ]
      }
    ]
  },
  {
    version: "2.3.17",
    date: 1797550000,
    changes: [
      {
        title: "Real-Time Beatmap Counter, HDD/SSD Adaptive Launcher, and .osu Validation",
        changes: [
          "Added mtime-cached real-time Beatmap Sets Found updates while osu!lazer imports new maps (with zero idle CPU/disk overhead).",
          "Added process-aware osu!.exe startup detection so cold boots adapt smoothly on both SSDs and HDDs without choking the system.",
          "Added ZIP central-directory .osu entry validation to quarantine malformed archives before osu!lazer throws database rollback errors."
        ]
      }
    ]
  },
  {
    version: "2.3.16",
    date: 1797540000,
    changes: [
      {
        title: "Instant Non-Blocking Import Launch",
        changes: [
          "Reverted osu!.exe launch to direct detached spawn with immediate first-batch delivery so osu!lazer opens instantly and the import button never stays grayed out."
        ]
      }
    ]
  },
  {
    version: "2.3.15",
    date: 1797530000,
    changes: [
      {
        title: "Reliable osu!lazer Launcher",
        changes: [
          "Fixed osu!lazer not launching during beatmap import by using Windows ShellExecute (shell.openPath) before sending beatmap batches."
        ]
      }
    ]
  },
  {
    version: "2.3.14",
    date: 1797520000,
    changes: [
      {
        title: "Import Timing Polish",
        changes: [
          "Increased osu!lazer cold-start import delay from 2.5s to 4.5s so beatmap batches import on the first click."
        ]
      }
    ]
  },
  {
    version: "2.3.13",
    date: 1797510000,
    changes: [
      {
        title: "Mirror Failover and Retry Fix",
        changes: [
          "Fixed DownloadController to validate primary .osz downloads and bypass the primary server during Retry Failed Maps so mirror failover always triggers."
        ]
      }
    ]
  },
  {
    version: "2.3.12",
    date: 1797500000,
    changes: [
      {
        title: "UI Label Polish",
        changes: [
          "Removed redundant description text under Download missing maps (from collections) and updated Settings labels to osu!(lazer)."
        ]
      }
    ]
  },
  {
    version: "2.3.11",
    date: 1797490000,
    changes: [
      {
        title: "Chromium Mirror Engine and UI Refinements",
        changes: [
          "Switched mirror fallback downloads to Chromium net.request to prevent TLS/Cloudflare blocks during Retry Failed Maps.",
          "Auto-refreshes Beatmap Sets Found counter automatically on Home without re-selecting your osu! (lazer) Folder Path.",
          "Updated Settings and Missing Maps headings to osu! (lazer) Folder Path and Download missing maps (from collections), restored the clean original Downloads Folder layout, and fixed -0.00MB/s speed display."
        ]
      }
    ]
  },
  {
    version: "2.3.10",
    date: 1797480000,
    changes: [
      {
        title: "Multipart OSZ Recovery and UI Polish",
        changes: [
          "Fixed Retry Failed Maps and Launch osu! and import beatmaps so multipart/form-data .osz archives unwrap cleanly into valid ZIPs without false import failures.",
          "Matched the live Status readout text size in the Downloads Folder panel to the collection progress readout."
        ]
      }
    ]
  },
  {
    version: "2.3.9",
    date: 1797470000,
    changes: [
      {
        title: "Tracked Mirror Retries and Auto-Navigation",
        changes: [
          "Retry Failed Maps now queues directly into the Downloads screen with live progress, speed, ETA, and tab-switch persistence.",
          "Clicking Download Missing Maps or Retry Failed Maps now automatically navigates to the Downloads screen.",
          "Added a live background status readout inside the Downloads Folder panel."
        ]
      }
    ]
  },
  {
    version: "2.3.8",
    date: 1797460000,
    changes: [
      {
        title: "Direct Mirror Recovery",
        changes: [
          "Fixed Retry Failed Maps and fallback mirror downloads by bypassing the failing primary server, fixing TLS compatibility, and prioritizing catboy.best, osu.direct, nerinyan.moe, and nekoha.moe."
        ]
      }
    ]
  },
  {
    version: "2.3.7",
    date: 1797450000,
    changes: [
      {
        title: "Multipart OSZ Unwrapping and Launcher Fix",
        changes: [
          "Automatically strips HTTP multipart/form-data wrappers from downloaded .osz archives so valid beatmaps never get flagged as corrupted.",
          "Fixed osu!lazer launching by starting osu!.exe in its working directory before passing .osz batches."
        ]
      }
    ]
  },
  {
    version: "2.3.6",
    date: 1797440000,
    changes: [
      {
        title: "Bug Fixes",
        changes: [
          "Fixed valid .osz beatmap archives being falsely flagged as corrupted during import.",
          "Fixed negative Remaining Downloads counters and prevented duplicate clicks on Retry Failed Maps."
        ]
      }
    ]
  },
  {
    version: "2.3.5",
    date: 1797430000,
    changes: [
      {
        title: "Failed Map Recovery",
        changes: [
          "Added a one-click Retry Failed Maps button to the Downloads Folder panel to automatically re-queue corrupted or failed beatmapsets from the Failed folder across all 5 mirrors."
        ]
      }
    ]
  },
  {
    version: "2.3.4",
    date: 1797420000,
    changes: [
      {
        title: "Beatmap Validation and Import Safety",
        changes: [
          "Added automatic ZIP and .osu content validation on every download so broken mirror responses trigger fallback mirrors instead of saving corrupted .osz files.",
          "Automatically moves any invalid or corrupted .osz archives into a Failed subfolder before launching osu!lazer to prevent in-game import errors."
        ]
      }
    ]
  },
  {
    version: "2.3.3",
    date: 1797410000,
    changes: [
      {
        title: "UI Polish",
        changes: [
          "Fixed Downloads screen progress bar overflow, negative ETA clamping, layout squishing, and expand chevron rotation.",
          "Cleaned up the Downloads Folder panel to display the live .osz file count directly on the import button."
        ]
      }
    ]
  },
  {
    version: "2.3.2",
    date: 1797400000,
    changes: [
      {
        title: "Collections and Importing",
        changes: [
          "Added bulk hash resolution via the main beatmap database plus 5-mirror cascade fallback so full collections resolve accurately.",
          "Fixed Launch osu! and import beatmaps and Auto-Import by auto-detecting osu!.exe and passing .osz files directly in batches.",
          "Added a live .osz beatmap counter to the Downloads Folder panel.",
          "Persisted collection scan progress across tab switches so returning to Home restores the active progress bar."
        ]
      }
    ]
  },
  {
    version: "2.3.0",
    date: 1797378000,
    changes: [
      {
        title: "Multi-Mirror Cascade",
        changes: [
          "Added 5-mirror rotation and failover (hinamizawa.ai, catboy.best, osu.direct, nerinyan.moe, and nekoha.moe) for collection MD5 lookups to eliminate rate limits and detect unranked/graveyard beatmapsets.",
          "Added automatic 5-mirror .osz download fallback in DownloadController so graveyard and DMCA-removed maps download seamlessly when unavailable on the primary server."
        ],
      }
    ]
  },
  {
    version: "2.2.2",
    date: 1797371520,
    changes: [
      {
        title: "Database Safety & Collections",
        changes: [
          "Fixed realmreader to copy the osu!lazer Realm database to a temporary folder and open it strictly read-only (IsReadOnly = true), preventing any lock or corruption of the live database.",
          "Fixed Check Collections not scanning collection hashes due to iterating a Set instead of an Array."
        ],
      }
    ]
  },
  {
    version: "2.2.1",
    date: 1797367920,
    changes: [
      {
        title: "Collections",
        changes: [
          "Fixed Missing Maps collection checking by resolving beatmap MD5 hashes via public mirror APIs.",
        ],
      },
      {
        title: "Client",
        changes: [
          "Fixed the sidebar GitHub link to point directly to the Dericore fork and removed the unused Donate button.",
        ],
      }
    ]
  },
  {
    version: "2.2.0",
    date: 1797323400,
    changes: [
      {
        title: "Collections",
        changes: [
          "Restored the 'Download Missing Maps' feature for osu!lazer collections.",
          "Updated realmreader to extract BeatmapCollection MD5 hashes from client.realm and client_newer_version.realm."
        ],
      }
    ]
  },
  {
    version: "2.1.1",
    date: 1781552171,
    changes: [
      {
        title: "Client",
        changes: [
          "Fixed some bugs that appeared out of nowhere.",
          "Very likely added some hidden bugs"
        ],
      }
    ]
  },
  {
    version: "2.1.0",
    date: 1778785019,
    changes: [
      {
        title: "Client",
        changes: [
          "Added auto-importing.",
          "'Downloads Folder' and is now *really* mandatory to set to start a download.",
          "Changed the algorithm for searching for beatmaps user already has."
        ],
      }
    ]
  },
  {
    version: "2.0.0",
    date: 1778413287,
    changes: [
      {
        title: "Release",
        changes:[
          "Released v2.0.0"
        ]
      },
      {
        title: "Search",
        changes: [
          "Removed the 'auto-autocomplete' when typing certain letters and making it unable to delete the query."
        ]
      },
      {
        title: "Client",
        changes: [
          "Removed feature to move downloaded files to osu! folder because it wouldn't work with lazer anyway.",
          "Renamed 'Temporary Folder' to 'Downloads Folder' and is now mandatory to set to start a download.",
          "Reimplemented algorithm for lazer to search for beatmaps user already has."
        ],
      }
    ]
  },
  {
    version: "1.3.0",
    date: 1669446685871,
    changes: [
      {
        title: "Server",
        changes: [
          "Added all unranked beatmaps to the database",
          "Improved performance of querying",
          "Fixed unranked map filter",
          "V2 metrics and filter API",
          "Added ranked mapper special filter",
          "Added script to fetch new beatmaps",
          "Added script to update existing beatmap data",
          "Improved security"
        ]
      },
      {
        title: "Search",
        changes: [
          "Added 'Simple Query' mode",
          "Added share filter feature",
          "Renamed farm and stream filters under 'special'",
          "Added ordering when query limit is enabled",
        ]
      },
      {
        title: "Downloads",
        changes: [
          "Added temporary download folder support",
          "Added custom download client",
          "Added support for multiple downloads",
          "Improved download time estimation",
        ]
      },
      {
        title: "Client",
        changes: [
          "Added categories to changelog",
          "Added discord and donation links",
          "Various UI improvements",
        ],
      }
    ]
  },
  {
    version: "1.2.0",
    date: 1654838371361,
    changes: [
      {
        title: "Server",
        changes: [
          "Added tournament maps from 2019-2021 to the database",
          "Moved beatmap storage to Cloudflare R2",
        ],
      },
      {
        title: "Search",
        changes: [
          "Added support for concurrent downloads",
          "Added tournament archetypes to the query selector",
        ],
      },
      {
        title: "Client",
        changes: [
          "Added changelog",
        ],
      }
    ]
  }
]
