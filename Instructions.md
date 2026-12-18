# Instructions

How to get BatchLog running from a fresh clone, what you should see, and how to run the tests. It assumes you know how to use a terminal and a browser, and nothing about this project. Setup takes about two minutes.

## Access / hosting

**Live app: https://rdeguz22.github.io/batchlog/**

This is the fastest way to try BatchLog: open it on a phone or in a browser's device toolbar, and it starts on the About You screen ([What you should see](#3-what-you-should-see)). Nothing to install, and no account.

- **Always a tested build.** The hosted app is published by our CI workflow from the `main` branch, and only after lint, types, every unit test and every end-to-end test have passed. It updates about five minutes after each merge to `main`.
- **Data stays separate.** Data is saved per website, so the hosted app keeps its own data, separate from a local copy.
- **Local fallback.** The local setup below works even if the hosted link is ever down. It needs no accounts, keys, `.env` file, database or internet connection after `npm install`.

## Local setup

### 1. Prerequisites

| Tool    | Version                                            | Check with       |
| ------- | -------------------------------------------------- | ---------------- |
| Node.js | **24 (LTS)**, or **22.12 or newer** in the 22 line | `node --version` |
| npm     | 10 or newer (comes with Node)                      | `npm --version`  |
| Git     | any recent version                                 | `git --version`  |
| Browser | current Chrome, Safari or Firefox                  |                  |

Node 25, Node 20 and older **are not supported**: our test runner (Vitest 5) doesn't support them, and `npm install` prints an `EBADENGINE` warning. **Node 26** is newer than our testing, so `npm install` also warns on it; please use Node 24. If you use [nvm](https://github.com/nvm-sh/nvm), `nvm install 24 && nvm use 24` sets up the right version. Otherwise, download Node 24 from [nodejs.org](https://nodejs.org/) (under "Previous releases" if the site offers 26 first).

### 2. Install and start

```bash
git clone https://github.com/rdeguz22/batchlog.git
cd batchlog
npm install
npm run dev
```

`npm install` takes about 30 seconds. `npm run dev` then prints something like:

```
  VITE v8.3.8  ready in 134 ms

  ➜  Local:   http://localhost:5173/batchlog/
  ➜  Network: use --host to expose
```

Open **http://localhost:5173/batchlog/** (the bare `http://localhost:5173/` redirects there). Leave the terminal running while you use the app; press `Ctrl+C` to stop it.

### 3. What you should see

The app is designed for a phone. On a computer, open the browser's device toolbar for the intended layout (Chrome: DevTools → Toggle device toolbar → iPhone 14, 390 × 844). It also works at full width, as a centred phone-width column.

1. **First launch:** the **About You** screen, marked "Step 1 of 2 · Optional".
2. Tap **Skip**. **Daily Goal** opens. Tap the **Maintain, 2,600 kcal** preset, then **Finish setup**.
3. **Home** ("Today") opens, with a calorie ring and an empty fridge.
4. **Every later visit** opens straight on Home, with your data. Everything is saved in this browser.

To start over at any time, use Home's **⋯** menu → **Reset all data**.

### 4. A five-minute tour of the seven tasks (optional)

This walks through the tasks from our specification in the order a real user would meet them. Tap **Load demo data** on the empty Home first if you want to skip building a batch.

| Task                             | Steps                                                                                                                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Set a daily goal              | Done in step 3 above. Change it later with **Edit daily goal** on Home; **What are macros?** explains your numbers.                                                                                                                                     |
| 2. Create and save a batch       | Tap **Start a new batch**. Name it, then **Add ingredients**: tap **+** next to Penne, type 500, tap **Add**; do the same for Chicken breast (1000). Tap **Done**, then **Next**. Type a scale reading of 4000, keep the large pot, tap **Save batch**. |
| 3. Log a portion by weight       | On the batch, tap **Use … g** next to the suggestion (or type a weight), then **Log portion**. A card shows the portion and what's left. Try **Undo**, then **Redo**.                                                                                   |
| 4. Log a portion without a scale | Open the **Container** tab: name the box, enter empty 350 and full 750, tap **Save container**. From then on, that tab logs 400 g in one tap.                                                                                                           |
| 5. Finish and close a batch      | Open the **Weigh rest** tab, enter 0 (nothing left), tap **Log portion**. The app offers **All logged. Close …?**; tap **Close batch** to see how much of what you cooked got logged.                                                                   |
| 6. Log food from outside a batch | On Home tap **Log other food**. Search for a food and add grams, copy one from a nutrition label, or use **Quick add** with just a name and calories. ✕ removes one, with Undo.                                                                         |
| 7. Review progress               | Tap the **Summary** tab: today against your goal, this week as a chart (**Show as table** for the numbers), today's portions, and every batch with **View summary**.                                                                                    |

Keyboard users: every control is reachable with Tab (Option+Tab in Safari), and Ctrl/⌘+Z and Ctrl+Y undo and redo.

### Production build (optional)

```bash
npm run build      # type-checks, then writes the static site to dist/
npm run preview    # serves dist/ at http://localhost:4173/batchlog/
```

The build is static files only. Any static host can serve `dist/`.

## Running the tests

```bash
npm test                   # 257 unit tests (Vitest), about 1 second
npx playwright install chromium webkit   # once: downloads the two test browsers
npm run e2e                # 93 end-to-end tests in Chromium and WebKit, 186 runs, about 2 minutes
```

`npm run e2e` starts the dev server itself if one isn't already running. A full pass ends with `Tests 257 passed (257)` for `npm test` and `186 passed` for `npm run e2e`.

Other checks:

```bash
npm run test:coverage      # unit tests with a coverage report (terminal table, plus coverage/index.html)
npm run lint               # ESLint and Prettier
npm run typecheck          # TypeScript
```

[Testing.md](Testing.md) explains what each test covers, how to read failures, and the few checks done by hand.

## Known issues

| Problem                                             | What to do                                                                                                                                                                                                                                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Wrong Node version**                              | On Node 26, 25 or 20, `npm install` prints `EBADENGINE` and the tests may not run. Switch to Node 24 (see Prerequisites).                                                                                                                                                            |
| **Port 5173 already in use**                        | Vite picks the next free port (5174 …); use the address it prints. `npm run e2e` expects port 5173, so stop the other server first.                                                                                                                                                  |
| **`Executable doesn't exist` from Playwright**      | The test browsers aren't installed. Run `npx playwright install chromium webkit` once. On Linux, add `--with-deps` to also install the system libraries.                                                                                                                             |
| **The hosted link shows an older version or a 404** | It is published from `main` only, after CI passes. Check the latest run under the repository's **Actions** tab; a failed test stops the deploy on purpose. A 404 means GitHub Pages isn't turned on (Settings → Pages → Source: GitHub Actions). The local setup above always works. |
| **Data seems to have vanished**                     | Data is saved in that browser's localStorage only. A different browser, a private window or clearing site data starts fresh. This is by design (no server); see README → Known limitations.                                                                                          |
| **A red line says changes can't be saved**          | The browser is blocking storage (some private modes do). The app still works, but nothing is kept after closing the tab.                                                                                                                                                             |
| **Using it on a phone**                             | Run `npm run dev -- --host` and open the "Network" address it prints, on a phone on the same Wi-Fi. Some campus and office networks block this; a phone hotspot works.                                                                                                               |
| **Firefox**                                         | Supported, but the automated tests run in Chromium and WebKit (Safari's engine); Firefox is checked by hand (Testing.md).                                                                                                                                                            |
| **Operating systems**                               | Developed and tested on macOS, and CI runs on Ubuntu 24.04. It should work on Windows with Node 24, but we haven't tested it there.                                                                                                                                                  |
