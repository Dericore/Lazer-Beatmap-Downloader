const path = require("path");
const package = require("../package.json");
require("dotenv").config();

const packageAssetsPath = path.join(__dirname, "..", "src", "render", "assets");

module.exports = {
  packagerConfig: {
    extraResource: [
      "./bin"
    ],
    asar: true,
    ignore: [/^\/(?!\.webpack|package\.json)/],
    icon: path.join(packageAssetsPath, "bbd.ico"),
    executableName: "lazer-beatmap-downloader",
  },
  publishers: [
    {
      name: "@electron-forge/publisher-github",
      config: {
        repository: {
          owner: "Dericore",
          name: "lazer-beatmap-downloader",
          authToken: process.env.GITHUB_TOKEN,
        },
        draft: true,
      },
    },
  ],
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        setupExe: "lazer-beatmap-downloader-setup.exe",
        setupIcon: path.join(packageAssetsPath, "bbd.ico"),
        icon: path.join(packageAssetsPath, "bbd.ico"),
        iconUrl:
          "https://githubusercontent.com",
        authors: "Dericore",
      },
    },
    {
      name: "@electron-forge/maker-dmg",
      config: {
        icon: path.join(packageAssetsPath, "bbd.png"),
        overwrite: true,
        name: "Lazer Beatmap Downloader", // NEEDS TO BE SHORTER THAN 27 CHARACTERS
      },
    },
    {
      name: "@electron-forge/maker-deb",
      config: {
        icon: path.join(packageAssetsPath, "bbd.png"),
      },
    },
  ],
  plugins: [
    {
      name: "@electron-forge/plugin-webpack",
      config: {
        mainConfig: "./.config/webpack.main.config.js",
        renderer: {
          config: "./.config/webpack.renderer.config.js",
          devContentSecurityPolicy: `default-src * 'unsafe-inline' 'unsafe-eval'; script-src * 'unsafe-inline' 'unsafe-eval'; connect-src * 'unsafe-inline'; img-src * data: blob: 'unsafe-inline'; frame-src *; style-src * 'unsafe-inline';`,
          port: 3000,
          entryPoints: [
            {
              html: "./src/render/index.html",
              js: "./src/renderer.tsx",
              name: "main_window",
              preload: {
                js: "./src/preload.ts",
              },
            },
          ],
        },
      },
    },
  ],
};
