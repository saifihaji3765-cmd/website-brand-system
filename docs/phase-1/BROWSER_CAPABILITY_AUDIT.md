# Phase 1A — Browser Capability Audit

| Field | Value |
|---|---|
| Document ID | P1A-03 |
| Version | 1.0 — Phase 1A |
| Date | 2026-12-02 |
| Status | Audit complete; remediation requires owner approval |
| Scope | Chromium, CDP, Puppeteer, Playwright, Stagehand, Browser Use, Crawlee, Lighthouse and axe on Android 13 / ARM64 |
| Evidence basis | Direct runtime probes on 2026-12-02; installed package metadata; probe artifacts in `/data/data/com.termux/files/usr/tmp/opencode/` |
| Related | `TOOLCHAIN_AUDIT.md`, `BUILD_COMPATIBILITY.md`, `FOUNDATION_REMEDIATION_PLAN.md`, `../architecture/TOOL_AND_BROWSER_ARCHITECTURE.md` |

> **Post-audit status (2026-12-02):** this audit describes the pre-remediation browser toolchain.
> Phase 1 did not change the Android browser limitations: Playwright remains unsupported locally
> and Linux CI remains authoritative for E2E. See `PHASE_1_IMPLEMENTATION_REPORT.md` and
> `BUILD_AND_CI_RUNBOOK.md`.

> **Evidence rule:** installation is not capability. A library is marked working only where it
> controlled or inspected a real Chromium session. A browser tab is not a browser process, and a
> browser process is not five independent browsers.

---

## 1. Runtime facts

| Resource | Observed value |
|---|---|
| OS / ABI | Android 13, `arm64-v8a` |
| Chromium binary | `/data/data/com.termux/files/usr/bin/chromium-browser` |
| Chromium version | `158.0.8127.88` (`Chrome/158.0.8127.88`) |
| CDP endpoint | Local `http://127.0.0.1:<port>` with `webSocketDebuggerUrl` |
| Node.js | `v24.22.3` |
| Puppeteer Core | `25.19.0` |
| Playwright Core / Test | `1.65.1` |
| Stagehand | `4.5.0` |
| Crawlee | `3.18.2` |
| axe-core | `4.14.1` |
| Lighthouse | `13.6.0` |
| Memory | 7.3 GiB total, approximately 2.9 GiB available |
| Rendering | SwiftShader via ANGLE; software rendering |

The binary name matters: `chromium-browser` exists; `chromium` is not the command used by these
probes. Puppeteer Core does not download a browser, so the explicit `executablePath` is required.

---

## 2. Capability summary

| Capability | Status | Evidence | Important limit |
|---|---|---|---|
| Chromium headless launch | **Verified** | Launched `--headless=new` with a temporary profile | One process is the comfortable local unit |
| CDP endpoint | **Verified** | `/json/version` returned a WebSocket debugger URL | Localhost only |
| Puppeteer Core launch and attach | **Verified** | Launched Chromium directly and connected over CDP | Explicit executable path required |
| Navigation and DOM read | **Verified** | Title and `h1` read from a local server | Probe page only |
| Typing and clicking | **Verified** | Typed `probe`, clicked `Go`, observed `Hello probe` | One simple interaction path |
| Screenshot | **Verified** | `interaction.png`, 12,121 bytes | Local evidence artifact |
| Session persistence | **Verified** | `localStorage` survived browser restart with the same profile | Only same-profile persistence; no login flow tested |
| Five logical pages | **Verified** | Five pages in one browser, markers `0`–`4` | One browser process, not five browsers |
| Two independent browsers | **Verified** | Two Chromium processes ran concurrently | Five independent processes were not tested |
| WebGL2 | **Verified** | WebGL 2.0 through ANGLE/SwiftShader | Software renderer; not device performance |
| axe-core via CDP | **Verified** | Detected critical `image-alt` violation | Probe page; no route suite |
| Lighthouse | **Verified with workaround** | Manual Chromium + `--port`; performance 0.85 / accessibility 1.0 | Auto-launch broken; SwiftShader scores |
| Playwright | **Blocked** | `Unsupported platform: android` | Fails even with `connectOverCDP` |
| Crawlee HTTP crawler | **Verified** | `CheerioCrawler`: 1/1 request succeeded | HTTP only; no JS execution |
| Crawlee browser crawler | **Blocked** | `PlaywrightCrawler` fails through Playwright | No local browser crawler |
| Stagehand local browser | **Verified** | Explicit Chromium path; title and `h1` read | AI `observe`/`extract` need an LLM |
| Stagehand AI actions | **Blocked** | `An LLM was not configured...` | No provider key/budget |
| Browser Use / Browser Harness | **Verified control plane** | Attached via `BU_CDP_URL`; page info and `h1` returned | Agent needs an LLM; no agent run |
| Browserbase | **Blocked** | No project/credentials | Paid external service |

---

## 3. CDP and Puppeteer evidence

The browser probe launched Chromium with a temporary profile and a fixed CDP port, then attached
with Puppeteer Core:

```bash
chromium-browser \
  --headless=new \
  --no-sandbox \
  --disable-dev-shm-usage \
  --remote-debugging-address=127.0.0.1 \
  --remote-debugging-port=9341 \
  --user-data-dir=/data/data/com.termux/files/usr/tmp/opencode/phase1a-browser-evidence/profile-a \
  --no-first-run \
  --no-default-browser-check \
  about:blank
```

The probe results:

| Check | Observed value |
|---|---|
| CDP WebSocket | Present |
| Navigation title | `Phase 1A probe` |
| Interaction | Typed `probe`, clicked `Go`, output `Hello probe` |
| Response cache header | `no-store` from the local probe server |
| Screenshot | 12,121 bytes |
| axe injection | `true` |
| axe violations | 1 × `image-alt` |
| WebGL2 | `true` |
| WebGL vendor | `Google Inc. (Google)` |
| WebGL renderer | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)` |
| Local storage after restart | Present and equal to the written value |
| Five-page lane markers | `0`, `1`, `2`, `3`, `4` |
| Two-process check | Both returned title `Phase 1A probe` and `h1` `Browser probe` |

Console output included:

```text
warn: []Automatic fallback to software WebGL has been deprecated. Please use the
--enable-unsafe-swiftshader flag to opt in to lower security guarantees for
trusted content.
```

This warning confirms software-rendered WebGL. It is useful for a fallback smoke test, not for
claims about GPU performance on real phones.

### 3.1 What “five lanes” actually proved

The verified configuration was:

- **one** Chromium browser process;
- **five** pages created in parallel in that process;
- each page loaded the probe URL with a different lane marker;
- all five pages were closed cleanly.

A separate check started **two** Chromium processes at the same time and both served a page. There
is **no evidence** for five independent browser processes, five independent profiles, or five
isolated authenticated sessions. Do not describe the five-lane product concept as five independent
browsers.

### 3.2 Session persistence

`localStorage` survived a browser stop and restart when the same `--user-data-dir` was reused. This
proves profile persistence works. It does not prove authenticated session persistence, cookie
encryption on Android, or safe handling of customer credentials.

For research and audit work, use a fresh temporary profile per run unless a task explicitly requires
a persistent session. A persistent profile must be treated as sensitive local state and excluded
from Git and backups unless encrypted and specifically approved.

---

## 4. Playwright

Playwright is installed but cannot initialize its browser registry on Android:

```text
Error: Unsupported platform: android
    at computeDefaultCacheDirectory (.../playwright-core/lib/coreBundle.js:34369:9)
    at defaultCacheDirectory (...)
    at defaultRegistryDirectory (...)
```

The failure occurs during module initialization, before a browser is launched. A direct
`chromium.connectOverCDP('http://127.0.0.1:9225')` attempt produced the same platform error. It is
not possible to use Playwright locally merely as an attach client to the working Chromium.

Consequences:

- `npx playwright test` cannot run on this device.
- `@axe-core/playwright` cannot run its Playwright test wrapper locally.
- Crawlee’s `PlaywrightCrawler` cannot run.
- Playwright E2E must run on Linux CI or another supported platform.

---

## 5. Stagehand

Stagehand is installed as `@browserbasehq/stagehand@4.5.0`. The import path that worked in the probe
was:

```js
const mod = await import(
  '/data/data/com.termux/files/home/website-brand/toolbox/node_modules/@browserbasehq/stagehand/dist/index.mjs'
);
```

Auto-discovery does not work:

```text
localBrowser.launch({ headless: true })
→ Chrome launching is not supported on android
```

Supplying the Chromium executable explicitly works:

```js
const browser = await mod.localBrowser.launch({
  executablePath: '/data/data/com.termux/files/usr/bin/chromium-browser',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
```

The probe then created a Stagehand session and read a real page:

```text
localBrowser.launch ok
Stagehand.create ok
page? true
title Probe Site
h1 Probe
```

AI actions are not available without a provider:

```text
observe error: An LLM was not configured during Stagehand initialization
extract error: An LLM was not configured during Stagehand initialization
```

Browserbase-hosted Stagehand is also unavailable because no Browserbase project, API key or budget
is configured. The local browser control path works; the agent path is blocked by credentials, not
by Android.

---

## 6. Browser Use and Browser Harness

The Python virtual environment contains:

| Package | Version | Status |
|---|---:|---|
| `browser-use` | 1.0.9 | Imports; agent needs an LLM provider |
| `browser-harness` | 0.1.13 | Attached to local Chromium over CDP; verified |
| `openai` | 3.61.0 | Installed; no key configured |
| `anthropic` | 2.15.0 | Installed; no key configured |
| `google-genai` | 2.34.0 | Installed; no key configured |

Browser Use 1.0.9 no longer depends on Playwright for its control plane; `browser-harness` uses raw
CDP. With `BU_CDP_URL` pointed at the already-running Chromium, the harness returned:

```text
{'url': 'http://127.0.0.1:8794/index.html', 'title': 'Probe Site',
 'w': 780, 'h': 493, 'sx': 0, 'sy': 0, 'pw': 780, 'ph': 493}
Probe
```

That verifies local tab inspection and DOM evaluation. It does **not** verify an autonomous Browser
Use agent, because no model provider was configured. Any agent run must be treated as blocked until
an approved provider, spend cap and data-handling policy exist.

---

## 7. Crawlee

`CheerioCrawler` worked against a local page:

```text
Final request statistics: {"requestsFinished":1,"requestsFailed":0,...}
{"ok":true,"seen":[{"url":"http://127.0.0.1:37701/","title":"Crawlee probe","h1":"ok"}]}
```

This is suitable for static HTML research where JavaScript rendering is unnecessary.

`PlaywrightCrawler` failed through Playwright’s platform check:

```text
Error: Unsupported platform: android
```

The Puppeteer-based Crawlee path was not audited. Do not assume it works because Puppeteer Core
works; test it separately before adopting it. For now, use Cheerio for HTTP crawling and the
Puppeteer/CDP harness for rendered pages.

---

## 8. Lighthouse

Lighthouse’s automatic browser launch is broken on Android. `chrome-launcher@1.2.3` has no
`android` platform entry:

```text
Runtime error encountered: chromeFinder[getPlatform(...)] is not a function
TypeError: chromeFinder[getPlatform(...)] is not a function
    at Launcher.getFirstInstallation (.../chrome-launcher/dist/chrome-launcher.js:151:43)
```

Setting `CHROME_PATH` did not bypass the lookup; the same failure occurred.

The working path is to launch Chromium separately and point Lighthouse at its debugging port:

```bash
chromium-browser \
  --headless=new \
  --no-sandbox \
  --disable-dev-shm-usage \
  --remote-debugging-address=127.0.0.1 \
  --remote-debugging-port=9223 \
  --user-data-dir="$TMP/lighthouse-profile" \
  about:blank &

npx lighthouse http://127.0.0.1:3000 \
  --port=9223 \
  --output=json \
  --output-path="$TMP/lighthouse.json" \
  --chrome-flags="--headless=new --no-sandbox"
```

The probe produced a valid JSON report for a local page:

| Category | Score |
|---|---:|
| Performance | 0.85 |
| Accessibility | 1.0 |

These are probe-page scores under SwiftShader. They are not a brand-site baseline and not a
real-device performance claim. Lighthouse CI should be authoritative on Linux.

---

## 9. Accessibility with axe-core

`axe-core@4.14.1` was injected into the live Puppeteer page with `page.addScriptTag({ path:
.../axe.min.js })`. The probe ran WCAG 2.0 A/AA rules and found:

```json
{
  "violations": [
    {
      "id": "image-alt",
      "impact": "critical",
      "description": "Ensure <img> elements have alternative text or a role of none or presentation",
      "nodes": 1
    }
  ],
  "incomplete": 0
}
```

This proves the engine and evidence path work. It does not prove the site is accessible: there is no
site, no route inventory and no blocking threshold yet. `@axe-core/playwright` remains unusable
locally because its runner is Playwright.

---

## 10. Recommended browser architecture

The evidence supports a small local browser pool, not five independent browsers.

```
Job queue
  │
  ├── HTTP research lane
  │     └── Crawlee CheerioCrawler (no JS)
  │
  ├── Rendered-page lane
  │     └── one Chromium process
  │           ├── isolated context/page per job (up to 5 logical pages)
  │           ├── Puppeteer Core over CDP
  │           ├── axe-core injection
  │           └── screenshots + console/header capture
  │
  ├── Session lane
  │     └── separate persistent profile only when explicitly required
  │
  ├── Audit lane
  │     └── Lighthouse against a manually launched Chromium `--port`
  │
  └── CI lane
        └── Playwright + @axe-core/playwright + Lighthouse on Linux
```

Rules:

1. Use Puppeteer Core with an explicit `chromium-browser` path for local control.
2. Use a fresh temporary profile per job; isolate persistent sessions.
3. Cap local concurrency at one Chromium process by default. Two processes were verified, but
   five were not, and available RAM is limited.
4. Use pages/contexts for parallel logical lanes; do not call them independent browsers.
5. Close pages and browsers deterministically; kill orphan processes by port/profile.
6. Add per-job timeouts, navigation limits, download blocking and console capture.
7. Do not bypass authentication, paywalls, CAPTCHAs or robots/terms restrictions.
8. Use Stagehand local only with an explicit executable path; keep AI actions disabled until a
   provider and budget are approved.
9. Use Browser Harness over `BU_CDP_URL` for Python tab control; do not assume an agent is safe to
   run without provider controls.
10. Run Playwright E2E and full route-level axe/Lighthouse gates in Linux CI.

---

## 11. Operational and security limits

| Limit | Implication |
|---|---|
| Software WebGL via SwiftShader | 3D results are functional, not performance evidence |
| One comfortable Chromium process | Queue work; avoid uncontrolled parallelism |
| Five independent browsers untested | Do not claim five-browser isolation |
| No logged-in profile tested | Do not assume authenticated session portability |
| Playwright unavailable | No local Playwright runner, no `@axe-core/playwright` |
| Stagehand/Browser Use without LLM keys | No AI browser agent |
| No Browserbase credentials | No hosted browser fallback |
| Lighthouse auto-launch broken | Manual Chromium `--port` required |
| Android background limits | Long research runs can be killed; checkpoint work |
| SwiftShader warning | Treat WebGL fallback behavior as a required product path |

---

## 12. Acceptance criteria for browser remediation

The browser capability is ready for Phase 1 implementation when:

1. A local smoke script launches Chromium with an isolated profile and exits cleanly.
2. Navigation, DOM read, one interaction and one screenshot are asserted.
3. axe-core injection reports a deterministic result on a known page.
4. A Lighthouse JSON report is produced against a manually-launched Chromium.
5. A two-lane concurrency test runs within the documented memory cap.
6. A failed job leaves no browser process or profile lock behind.
7. Playwright and route-level axe/Lighthouse gates run in Linux CI.
8. No document or UI claims five independent browsers or real-device 3D performance.
9. AI browser control remains disabled until provider keys, spend caps and data policy are
   approved.

---

## 13. Evidence ledger

| # | Probe | Result |
|---:|---|---|
| 1 | `chromium-browser --version` | `158.0.8127.88` |
| 2 | CDP `/json/version` | WebSocket debugger URL present |
| 3 | Puppeteer Core attach | Connected; title and DOM read |
| 4 | Type/click interaction | `Hello probe` observed |
| 5 | Screenshot | 12,121 bytes |
| 6 | Same-profile restart | `localStorage` persisted |
| 7 | Five pages in one process | Markers `0`–`4` |
| 8 | Two Chromium processes | Both loaded the probe page |
| 9 | WebGL2 | ANGLE/SwiftShader renderer |
| 10 | axe-core injection | Critical `image-alt` violation |
| 11 | Playwright launch | `Unsupported platform: android` |
| 12 | Playwright `connectOverCDP` | Same platform failure |
| 13 | Crawlee `CheerioCrawler` | 1/1 request succeeded |
| 14 | Crawlee `PlaywrightCrawler` | Playwright platform failure |
| 15 | Stagehand without path | `Chrome launching is not supported on android` |
| 16 | Stagehand with explicit path | Title and `h1` read |
| 17 | Stagehand `observe`/`extract` | No LLM configured |
| 18 | Browser Harness via CDP | Page info and `h1` read |
| 19 | Lighthouse auto-launch | `chromeFinder[getPlatform(...)] is not a function` |
| 20 | Lighthouse manual port | JSON produced; perf 0.85 / a11y 1.0 |

---

## 14. Conclusion

Local browser capability is real and useful: Chromium, CDP, Puppeteer, screenshots, interaction,
profile persistence, axe injection, manual Lighthouse and two concurrent browser processes all
work. The five-lane concept is currently a five-page test in one browser, not five independent
browsers.

Playwright and Playwright-dependent tooling are hard-blocked on Android. AI browser agents are
blocked by missing provider credentials, not by Chromium. The correct split is:

- **Android:** Puppeteer/CDP smoke tests, screenshots, axe injection, manual Lighthouse, Stagehand
  local browser control without AI, Browser Harness without an agent.
- **Linux CI:** Playwright E2E, route-level axe, Lighthouse budgets, and parallel lane tests.
