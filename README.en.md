# PotatoST — Potato Incremental: From Kitchen to Cosmos

[Русский](README.md) · **English**

**Version 0.2.0 · The Raptor Conspiracy / velololo**

Start with a dull Soviet knife, peel your first potato, hire Grandma and work your way up to a potato singularity. PotatoST runs inside SillyTavern, so you can play while a reply is being generated and return to your chat at any time.

![The home kitchen in PotatoST](docs/kitchen.png)

[Mobile view](docs/mobile.png) · [All ten stages and five themes](docs/stages.webp)

The game runs locally in your browser. The artwork, font and synthesized sounds are bundled with the extension. There are no ads, paid features, API keys, model calls or CDN dependencies. PotatoST uses SillyTavern for the launch buttons, language and profile ID. It does not read chat history, change messages or insert game data into prompts.

Version 0.2.0 was tested with SillyTavern 1.18.0, 1.19.0 and 1.19.1 in Chromium on Linux. See [test coverage and limitations](#tests-and-development) below.

## Installation

Install on the device that runs the SillyTavern server. You can play from any supported browser connected to that server. PotatoST needs no npm packages, build step or other extension.

### SillyTavern extension manager

1. In SillyTavern, open **Extensions → Install extension**.
2. Paste `https://github.com/velololo/PotatoST`. Leave **Branch or tag name** blank to install from the default branch, `main`.
3. Check that the owner is `velololo`, confirm the installation and reload SillyTavern.
4. Choose **PotatoST** in the magic wand menu next to the message box or in the **Extensions** panel.

The public repository requires no GitHub token. If Git is unavailable on the server, use [ZIP installation](#zip-installation).

### ZIP installation

Use whichever archive you have available.

- **GitHub source archive.** Select the `main` branch on GitHub and choose **Code → Download ZIP**. Extract the archive, rename the extracted `PotatoST-main` folder to `PotatoST` and copy it into your profile's extensions directory.
- **Installable ZIP.** Extract `PotatoST-0.2.0.zip` directly into your profile's extensions directory. This archive already includes the `PotatoST` folder. You can generate it from the source with `python tools/package.py`.

The final path should be `SillyTavern/data/<profile>/extensions/PotatoST/manifest.json`. Single-user installations typically use `default-user`. If you configured a different data directory, start from that directory.

- **Windows.** In File Explorer, use **Extract All** and place the `PotatoST` folder inside `extensions`.
- **Android / Termux.** If Termux can already access your Downloads folder, run the following command from the SillyTavern directory for the installable ZIP and the default profile.

```sh
unzip ~/storage/downloads/PotatoST-0.2.0.zip -d data/default-user/extensions
```

Reload SillyTavern and launch **PotatoST** from the wand menu or **Extensions**. If it is missing, make sure third-party extensions are enabled and check for an extra folder such as `PotatoST/PotatoST`.

Before updating, export your save as JSON. For a Git installation, use the ST extension manager to update. For a ZIP installation, replace the files in the same folder and reload ST. Your browser stores game progress separately from the extension files.

### Upgrading from 0.1.0

Update PotatoST in **Extensions** and reload SillyTavern. On first launch the game archives the original JSON and keeps your purchases, statistics and medals. Your current stage and production speed may change under the new rules. Find the original file under **Settings → Progress → Download pre-update save**.

To try the new economy from the beginning, export your current game and choose **Start fresh with the new balance**. Confirmation clears progress, including starch and medals, while keeping your settings, appearance and pre-update archive. A full reset also removes those.

## Playing outside SillyTavern

Run `python tools/package.py` to create `dist/PotatoST-0.2.0.html`. This single file includes the modules, styles and font. Open it in a recent browser with import map support. Some browsers restrict local files or their storage.

To play directly from a source checkout, run this command from the project directory and open [127.0.0.1 on port 3000](http://127.0.0.1:3000/).

```sh
python -m http.server 3000 --bind 127.0.0.1
```

On Windows, you can use `py -3` in place of `python`. The server must serve `.mjs` as JavaScript. Opening the source `index.html` through a file manager can prevent modules from loading. Standalone mode has its own save. Use JSON export and import to move a game into ST.

## How to play

| Action | Controls |
| --- | --- |
| Peel a strip | Tap or click the potato. With keyboard focus on the potato, press Space or Enter. |
| Upgrade your tool | Choose **Tools** and press the price button. Tools unlock in order. |
| Hire producers | Open **Automation**, choose ×1, ×10, ×100 or MAX and press the price. |
| Check the next milestone | Select the stage name above the potato. |
| View statistics | Select the balance or **Statistics**. Scroll down to the shop on narrow screens. |
| Return to peeling | Scroll up or tap the arrow above the shop list on mobile. |
| Keep the chat accessible | Use compact mode or minimize with the minus button. Tap the potato icon to return. |
| Navigate by keyboard | Tab and Shift+Tab move focus. Esc cancels a confirmation, goes back or minimizes the game. |

### From your first potato to automation

Your first potato takes eight ordinary taps. A sharpened knife costs 18 potatoes. Open **Upgrades** and buy **Knife skills** for 55 to add two units of power. Grandma costs 100 and peels 0.23 potatoes per second, even while you chat.

- **Combo** builds at one tap per second. Eight taps warm it up and 50 give the full base bonus of 20%. After an eight-second break the bonus fades gradually. You keep your potatoes and partial peel.
- **21 tools** and upgrades improve click power, critical hits and batch size. Excess work carries over, including fractions. Golden potatoes wait for you and grant extra potatoes or a temporary boost to manual or automated production.
- **10 producer types** earn a base bonus of 15% at 10, 25, 50, 100, 150 and 200 units of the same type. Purchases spend your available balance. All ten stages follow total production in the current cycle. There are 50 medals to earn.

### Prestige and starch

**Prestige is optional.** Produce 1.5 million potatoes in a cycle to earn your first 6 starch. Longer cycles yield more. Open **Prestige** to preview your reward and confirm when ready. Ordinary purchases, balance, stage and temporary boosts reset. Starch, permanent upgrades, lifetime statistics, achievements and settings carry over.

Choose from 31 permanent upgrades spanning 632 levels in four branches. Invest in automation and offline production, manual peeling, faster starts or starch rewards. Starting capital, tools and grandmas arrive at your next reset. Each upgrade shows the price and effect of its next level.

In [24 simulations](docs/BALANCE.md) at three taps per second with mixed purchases, prestige unlocked in about 45 minutes. Clicks accounted for 84.5–88.1% of production at that point. Timing depends on play style and purchase order.

### Settings and saves

Choose Russian or English, pick one of five themes and customize the colors. You can use a PNG, WebP or JPEG background up to 1 MiB. Adjust text and potato size, motion intensity and volume. Sound, peel particles, animation and vibration have separate controls. The game also respects your system's reduced motion setting.

All chats in the same ST profile share one browser save. Progress is saved every five seconds, when the game closes and when the page becomes hidden. You can earn up to eight hours of offline production per absence, with upgrades available through **Root cellar** and **Permafrost**. The game shows your earnings when you return.

Use **Settings → Progress → Export JSON** to back up the game, including appearance and background. Import validates the file and asks before replacing your progress. Use JSON to move between browsers, devices, addresses or ports.

## Tests and development

Integration tests ran against local SillyTavern servers with a local Git repository and a simulated, non-streaming Kobold backend. The ZIP installation and profile separation tests ran on ST 1.19.1. Touch input was emulated. Physical Android devices, Termux and Windows were outside the test matrix.

The engine in `src/engine.mjs` runs without a browser. `src/config.mjs` holds the economy parameters. The SillyTavern adapter lives in `index.js`, and the Shadow DOM interface is in `src/ui.mjs`, `src/views.mjs` and `style.css`.

Use Node.js 24 for the tests and simulation. Packaging requires only the Python 3 standard library.

```sh
node --test --test-isolation=none tests/*.test.mjs
node tests/simulate.mjs
node tests/simulate.mjs --sample
python tools/package.py
```

The installable ZIP and standalone HTML are written to `dist/`. Additional documentation is available in Russian.

- [Compatibility, browser tests and limitations](docs/COMPATIBILITY.md)
- [Economy and simulation results](docs/BALANCE.md)
- [Save recovery, migration and multiple tabs](docs/STORAGE.md)
- [Changelog](CHANGELOG.md)

## Licenses

The source code and original SVG artwork are licensed under [MIT](LICENSE). The included copy of [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) is licensed under the [SIL Open Font License 1.1](OFL-Nunito.txt).
