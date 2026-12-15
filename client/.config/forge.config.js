module.exports = {
  "packagerConfig": {
    "extraResource": [
      "./bin"
    ],
    "asar": true,
    "ignore": [
      {}
    ],
    "icon": "C:\\Users\\deric\\Downloads\\lbd-v221\\client\\src\\render\\assets\\bbd.ico",
    "executableName": "lazer-beatmap-downloader"
  },
  "publishers": [
    {
      "name": "@electron-forge/publisher-github",
      "config": {
        "repository": {
          "owner": "Dericore",
          "name": "lazer-beatmap-downloader"
        },
        "draft": true
      }
    }
  ],
  "makers": [
    {
      "name": "@electron-forge/maker-squirrel",
      "config": {
        "setupExe": "lazer-beatmap-downloader-setup.exe",
        "setupIcon": "C:\\Users\\deric\\Downloads\\lbd-v221\\client\\src\\render\\assets\\bbd.ico",
        "icon": "C:\\Users\\deric\\Downloads\\lbd-v221\\client\\src\\render\\assets\\bbd.ico",
        "iconUrl": "https://githubusercontent.com",
        "authors": "Dericore"
      }
    },
    {
      "name": "@electron-forge/maker-dmg",
      "config": {
        "icon": "C:\\Users\\deric\\Downloads\\lbd-v221\\client\\src\\render\\assets\\bbd.png",
        "overwrite": true,
        "name": "Lazer Beatmap Downloader"
      }
    },
    {
      "name": "@electron-forge/maker-deb",
      "config": {
        "icon": "C:\\Users\\deric\\Downloads\\lbd-v221\\client\\src\\render\\assets\\bbd.png"
      }
    }
  ],
  "plugins": [
    [
      "@electron-forge/plugin-webpack",
      {
        "mainConfig": "./.config/webpack.main.config.js",
        "renderer": {
          "config": "./.config/webpack.renderer.config.js",
          "devContentSecurityPolicy": "default-src * 'unsafe-inline' 'unsafe-eval'; script-src * 'unsafe-inline' 'unsafe-eval'; connect-src * 'unsafe-inline'; img-src * data: blob: 'unsafe-inline'; frame-src *; style-src * 'unsafe-inline';",
          "port": 3000,
          "entryPoints": [
            {
              "html": "./src/render/index.html",
              "js": "./src/renderer.tsx",
              "name": "main_window",
              "preload": {
                "js": "./src/preload.ts"
              }
            }
          ]
        }
      }
    ]
  ]
};