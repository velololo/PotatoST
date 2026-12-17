# PotatoST — Potato Incremental: From Kitchen to Cosmos

[Русский](README.md) · **English**

**Version 0.1.0 · The Raptor Conspiracy / velololo**

Start with a dull Soviet knife, peel your first potato, hire Grandma and work your way up to a potato singularity. PotatoST runs inside SillyTavern, so you can play while a reply is being generated and return to your chat at any time.

![The home kitchen in PotatoST](docs/kitchen.png)

[Mobile view](docs/mobile.png) · [All ten stages and five themes](docs/stages.webp)

The game runs locally in your browser. The artwork, font and synthesized sounds are bundled with the extension. There are no ads, paid features, API keys, model calls or CDN dependencies. PotatoST uses SillyTavern for the launch buttons, language and profile ID. It does not read chat history, change messages or insert game data into prompts.

Version 0.1.0 was tested with SillyTavern 1.18.0, 1.19.0 and 1.19.1 in Chromium on Linux. See [test coverage and limitations](#tests-and-development) below.

## Installation

Install on the device that runs the SillyTavern server. You can play from any supported browser connected to that server. PotatoST needs no npm packages, build step or other extension.

**Private repository access.** While the repository is private, you need GitHub read access. If the Git client on your ST server cannot clone private repositories, use [ZIP installation](#zip-installation). Keep passwords and tokens out of the installation URL. ST may log that address.

### SillyTavern extension manager

1. In SillyTavern, open **Extensions → Install extension**.
2. Paste `https://github.com/velololo/PotatoST`. Enter `development` in **Branch or tag name**. This branch contains the extension manifest.
3. Check that the owner is `velololo`, confirm the installation and reload SillyTavern.
4. Choose **PotatoST** in the magic wand menu next to the message box or in the **Extensions** panel.

### ZIP installation

Use whichever archive you have available.

- **GitHub source archive.** Select the `development` branch on GitHub and choose **Code → Download ZIP**. Extract the archive, rename the extracted `PotatoST-development` folder to `PotatoST` and copy it into your profile's extensions directory.
- **Installable ZIP.** Extract `PotatoST-0.1.0.zip` directly into your profile's extensions directory. This archive already includes the `PotatoST` folder. You can generate it from the source with `python tools/package.py`.

The final path should be `SillyTavern/data/<profile>/extensions/PotatoST/manifest.json`. Single-user installations typically use `default-user`. If you configured a different data directory, start from that directory.

- **Windows.** In File Explorer, use **Extract All** and place the `PotatoST` folder inside `extensions`.
- **Android / Termux.** If Termux can already access your Downloads folder, run the following command from the SillyTavern directory for the installable ZIP and the default profile.

```sh
unzip ~/storage/downloads/PotatoST-0.1.0.zip -d data/default-user/extensions
```

Reload SillyTavern and launch **PotatoST** from the wand menu or **Extensions**. If it is missing, make sure third-party extensions are enabled and check for an extra folder such as `PotatoST/PotatoST`.

Before updating, export your save as JSON. For a Git installation, use the ST extension manager to update. For a ZIP installation, replace the files in the same folder and reload ST. Your browser stores game progress separately from the extension files.

## Playing outside SillyTavern

Run `python tools/package.py` to create `dist/PotatoST-0.1.0.html`. This single file includes the modules, styles and font. Open it in a recent browser with import map support. Some browsers restrict local files or their storage.

To play directly from a source checkout, run this command from the project directory and open [127.0.0.1 on port 3000](http://127.0.0.1:3000/).

```sh
python -m http.server 3000 --bind 127.0.0.1
```

On Windows, you can use `py -3` in place of `python`. The server must serve `.mjs` as JavaScript. Opening the source `index.html` through a file manager can prevent modules from loading. Standalone mode has its own save. Use JSON export and import to move a game into ST.

## How to play

| Action | Controls |
| --- | --- |
| Peel a strip | Tap or click the potato. With keyboard focus on the potato, press Space or Enter. |
| Switch peeling modes | Use the hint with arrows under the tool or open Settings. |
| Swipe | Drag across unpeeled skin. Passing over a bare patch earns no extra progress. |
| Upgrade your tool | Choose **Tools** and press the price button. Tools unlock in order. |
| Hire producers | Open **Automation**, choose ×1, ×10, ×100 or MAX and press the price. |
| Check the next milestone | Select the stage name above the potato. |
| View statistics | Select the balance or **Statistics**. Scroll down to the shop on narrow screens. |
| Return to peeling | Scroll up or tap the arrow above the shop list on mobile. |
| Keep the chat accessible | Use compact mode or minimize with the minus button. Tap the potato icon to return. |
| Navigate by keyboard | Tab and Shift+Tab move focus. Esc cancels a confirmation, goes back or minimizes the game. |

It takes eight ordinary taps to peel your first potato. The sharpened knife costs 10 potatoes. Grandma costs 15 and peels 0.2 potatoes per second. Critical actions double your peeling power. The electric knife handles a whole potato at once. Laser and quantum tools work in batches, with excess work carried forward.

Purchases spend your available balance. Stage progression follows total production for the current cycle. Each producer doubles its output when you own 10, 25, 50 and 100 units of that type. A golden potato waits until you peel it, then grants extra potatoes or a one-minute boost. There are 13 achievements to earn.

**Prestige is optional.** Produce one billion potatoes in a cycle to unlock a fresh start. Check the starch reward before confirming. The reset clears ordinary purchases, your balance, the current stage and temporary boosts. Starch, permanent upgrades, lifetime statistics, achievements and settings carry over. Starting capital takes effect on the next reset.

### Settings and saves

Choose Russian or English, pick one of five themes and customize the colors. You can use a PNG, WebP or JPEG background up to 1 MiB. Adjust text and potato size, motion intensity and volume. Sound, peel particles, animation and vibration have separate controls. The game also respects your system's reduced motion setting.

All chats in the same ST profile share one browser save. Progress is saved every five seconds, when the game closes and when the page becomes hidden. You can earn up to eight hours of offline production per absence, with upgrades available through **Root cellar** and **Permafrost**. The game shows your earnings when you return.

Use **Settings → Progress → Export JSON** to back up the game, including appearance and background. Import validates the file and asks before replacing your progress. A full reset clears both local copies for this profile. Use JSON to move between browsers, devices, addresses or ports.

## Tests and development

Integration tests ran against local SillyTavern servers with a local Git repository and a simulated, non-streaming Kobold backend. The ZIP installation and profile separation tests ran on ST 1.19.1. Touch input was emulated. Physical Android devices, Termux, Windows and private GitHub authentication were outside the test matrix.

The engine in `src/engine.mjs` runs without a browser. `src/config.mjs` holds the economy parameters. The SillyTavern adapter lives in `index.js`, and the Shadow DOM interface is in `src/ui.mjs`, `src/views.mjs` and `style.css`.

Use Node.js 24 for the tests and simulation. Packaging requires only the Python 3 standard library.

```sh
node --test --test-isolation=none tests/*.test.mjs
node tests/simulate.mjs
python tools/package.py
```

The installable ZIP and standalone HTML are written to `dist/`. Additional documentation is available in Russian.

- [Compatibility, browser tests and limitations](docs/COMPATIBILITY.md)
- [Economy and simulation results](docs/BALANCE.md)
- [Save recovery, migration and multiple tabs](docs/STORAGE.md)
- [Changelog](CHANGELOG.md)

## Licenses

The source code and original SVG artwork are licensed under [MIT](LICENSE). The included copy of [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) is licensed under the [SIL Open Font License 1.1](OFL-Nunito.txt).
