# Tool and Browser Architecture

| Field | Value |
|---|---|
| Document ID | ARCH-05 |
| Version | 1.0 — Phase 0 |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Audit basis | `toolbox/reports/toolbox-manifest.json`, `toolbox/reports/toolbox-manifest.md`, direct runtime probes on 2026-12-02 |
| Environment | Android 13, ARM64, Termux, Node 24.22.3, Python 3.14.10 |

> **Independence:** this audit tests what actually runs. A package appearing in `package.json` or
> a manifest is not evidence that its capability works.

---

## 1. Environment snapshot

| Resource | Observed value | Implication |
|---|---|---|
| Platform | Android 13, aarch64 | Native packages must ship Android ARM64 binaries |
| Node.js | v24.22.3 | Modern runtime; `node:sqlite`, fetch and crypto available |
| npm | 12.2.3 | Installed packages manageable, but no installs in Phase 0 |
| Python | 3.14.10 (venv) | AI SDKs import; several native wheels are fragile |
| SQLite | 3.54.1, FTS5 verified | Suitable for local-first data and KB retrieval |
| Git | 2.56.1 | Available; project is **not** a git repository |
| Disk | 48 GB free of 108 GB | Adequate for dev; not a production storage plan |
| Memory | 7.4 GB total, ~2.7 GB available | One Chromium instance at a time |
| Secrets | No AI/browser/email/payment keys present | External capabilities are blocked |

## 2. Classification categories

| Category | Meaning |
|---|---|
| **Installed and verified** | Ran successfully in this environment with recorded evidence |
| **Installed but runtime unverified** | Package/CLI present, but the real workload was not exercised |
| **Missing** | Not installed or not configured; may be addable later |
| **Incompatible with Android** | Cannot run correctly on this platform as installed |
| **Optional** | Useful but not required for the core roadmap |
| **Requires external service** | Needs a network service, account or infrastructure |
| **Requires payment or credentials** | Needs a paid plan, API key or authorised account |

A tool may carry a secondary flag (for example, *verified locally* + *requires credentials for
production*).

## 3. Tool inventory and classification

### 3.1 Runtime and platform

| Tool | Version | Classification | Evidence / notes |
|---|---|---|---|
| Node.js | 24.22.3 | **Installed and verified** | `node --version` |
| npm | 12.2.3 | **Installed and verified** | `npm --version` |
| Git | 2.56.1 | **Installed and verified** | `git --version`; workspace is not a repo |
| SQLite + FTS5 | 3.54.1 | **Installed and verified** | In-memory `node:sqlite`; FTS5 query returned a row |
| Chromium | 158.0.8127.88 | **Installed and verified** | Binary is `chromium-browser`; headless `--dump-dom` returned rendered DOM |
| chromedriver | installed | **Installed but runtime unverified** | Not used; CDP chosen instead |
| ImageMagick | 7.1.2-36 | **Installed and verified** | `magick -version` |
| FFmpeg | 9.1 | **Installed and verified** | `ffmpeg -version` |
| GitHub CLI | 2.106.0 | **Installed but runtime unverified** | Present; auth state not tested |
| Wrangler | n/a | **Incompatible with Android** | Manifest reports installation/runtime incompatibility; not retested |

### 3.2 Browser automation

| Tool | Version | Classification | Evidence / notes |
|---|---|---|---|
| Puppeteer Core | 25.19.0 | **Installed and verified** | Connected over CDP to Chromium; read and set DOM |
| CDP (`/json/version`) | Chromium 158 | **Installed and verified** | Manual launch + WebSocket connection succeeded |
| Playwright Core | 1.65.1 | **Incompatible with Android** | Throws `Unsupported platform: android` during registry setup |
| Playwright Test | 1.65.1 | **Incompatible with Android** | Same platform failure; no E2E runner |
| Playwright (Python) | — | **Missing** | `ModuleNotFoundError: playwright` |
| @axe-core/playwright | 4.14.1 | **Incompatible with Android** (runner) | Depends on Playwright; axe engine itself could be injected via CDP (not built) |
| Stagehand (local) | 4.5.0 | **Incompatible with Android** (runtime) | Depends on a Playwright browser that cannot launch |
| Stagehand (Browserbase) | 4.5.0 | **Requires external service + payment/credentials** | No Browserbase key/project configured |
| Browser Use (Python) | 1.0.9 | **Installed but runtime unverified** | Import succeeds; requires LLM key and a working browser/CDP wiring |
| browser-harness | 0.1.13 | **Installed but runtime unverified** | Not exercised |
| cdp-use | 1.4.5 | **Installed but runtime unverified** | Alternative CDP client; not needed yet |
| Crawlee | 3.18.2 | **Installed, HTTP verified; browser crawler unverified** | `CheerioCrawler` parsed a local page; browser crawler depends on Playwright/Puppeteer setup |
| fetch-use | 0.4.0 | **Installed but runtime unverified** | Not exercised |

**Correction to the existing manifest:** it states Chromium launch failed. Headless Chromium
renders successfully under `--headless=new`. The real blocker is the Playwright platform check,
not Chromium itself.

### 3.3 Auditing, testing and quality

| Tool | Version | Classification | Evidence / notes |
|---|---|---|---|
| Lighthouse | 13.6.0 | **Installed and verified with workaround** | Auto-launch fails; auditing works when pointed at a manually launched Chromium via `--port` |
| Linkinator | 8.1.0 | **Installed and verified** | Scanned a local two-page site |
| Vitest | 5.1.2 | **Installed; CLI verified, tests unverified** | `vitest --version`; no project test run yet |
| ESLint | 10.16.0 | **Installed; CLI verified, config unverified** | `eslint --version` |
| Prettier | 3.10.1 | **Installed and verified CLI** | `prettier --version` |
| TypeScript | 7.0.2 | **Incompatible with Android** | Native compiler package `@typescript/typescript-android-arm64` missing; `tsc` crashes |
| Visual regression diffing | — | **Missing** | No pixel-diff tool installed |
| Cross-browser device lab | — | **Missing** | Only Chromium available locally |
| Load/performance testing | — | **Missing** | No k6/Artillery |
| Dependency/security scanning | — | **Missing** | `npm audit` not run; no SAST/secret scanner |
| Uptime monitoring | — | **Missing** | No external monitor |

### 3.4 Application framework and UI

| Tool | Version | Classification | Evidence / notes |
|---|---|---|---|
| Next.js | 16.4.6 | **Installed; CLI verified, build blocked** | `next --version`; Turbopack unsupported on Android, webpack build fails on `tsc` once tsconfig exists |
| React / React DOM | 19.3.1 | **Installed but runtime unverified** | Modules load; no app build verified |
| Tailwind CSS | 4.3.5 | **Installed but runtime unverified** | Android ARM64 oxide/lightningcss binaries are present; no full build tested |
| Radix UI primitives | 1.3–2.2 | **Installed but runtime unverified** | No component render/hydration test |
| Motion | 14.14.0 | **Installed but runtime unverified** | No animation test |
| GSAP | 3.15.1 | **Installed but runtime unverified** | No animation test |
| Three.js | 0.187.0 | **Installed; WebGL API verified, app unverified** | WebGL2 works under SwiftShader; no scene rendered |
| React Three Fiber | 9.8.2 | **Installed but runtime unverified** | No scene rendered |
| Drei | 10.7.9 | **Installed but runtime unverified** | No scene rendered |
| Lucide React | 1.85.0 | **Installed but runtime unverified** | Icons not rendered |

### 3.5 Data, AI and services

| Tool | Version | Classification | Evidence / notes |
|---|---|---|---|
| Python `openai` | 3.61.0 | **Installed; import verified, calls blocked** | No `OPENAI_API_KEY` |
| Python `anthropic` | 2.15.0 | **Installed; import verified, calls blocked** | No `ANTHROPIC_API_KEY` |
| Python `google-genai` | 2.34.0 | **Installed; import verified, calls blocked** | No Google/Gemini key |
| Pydantic | 2.14.3 | **Installed and import-verified** | Runtime validation available |
| Starlette / Uvicorn | 1.10.0 / 0.55.0 | **Installed; import verified, server unverified** | No service started |
| Pillow | 12.3.0 | **Installed and verified** | `from PIL import Image` succeeded |
| Python `mcp` | 2.3.0 | **Incompatible with Android** | Import fails loading a `cryptography` native symbol; direct `cryptography` import succeeds, root cause unresolved |
| Email/SMTP provider | — | **Missing** | No transactional email configured |
| Payment provider | — | **Missing** | No provider/credentials |
| E-signature provider | — | **Missing** | No provider/credentials |
| Vector database | — | **Optional / missing** | FTS5 can cover initial KB retrieval |
| glTF optimisation (Draco/meshopt/KTX2) | — | **Missing** | No `gltf-transform`, `basisu` or encoder tooling verified |
| Object storage | — | **Requires external service** | Local filesystem only today |
| Managed PostgreSQL | — | **Requires external service** | Not provisioned |
| Error tracking | — | **Requires external service** | Not configured |
| CI runner | — | **Missing** | No repository/CI configured |

## 4. What is genuinely possible today

| Capability | Status | Constraints |
|---|---|---|
| Serve static content locally | Possible | Next build blocked; static files possible |
| Headless page rendering | Possible | One Chromium instance; DBus noise; no sandbox in dev |
| Screenshot and DOM extraction | Possible | Via Puppeteer/CDP |
| Lighthouse audits | Possible | Manual Chromium launch + `--port` |
| WebGL smoke tests | Possible | SwiftShader only; not a real GPU performance signal |
| HTTP crawling | Possible | Respect robots/ToS; rate limits |
| Link checking | Possible | Local verified; external unverified |
| SQLite persistence + full-text search | Possible | Single-writer local use |
| Local image/video processing | Possible | CLI verified; pipeline unbuilt |
| AI-assisted features | Blocked | No keys, no budgets, no provider decision |
| E2E/a11y automation via Playwright | Blocked | Android unsupported |
| Email sending | Blocked | No provider |
| Payments/e-signature | Blocked | No provider |

## 5. Five browser research lanes

All lanes share one policy gateway, one evidence store and one rate limiter. They differ in
purpose, cadence and allowed sources.

| Lane | Purpose | Primary tools | Cadence | Concurrency | Outputs |
|---|---|---|---|---|---|
| 1. Market research | Demand, trends, expectations | HTTP fetch + Crawlee; browser fallback | Weekly | 1 | Trend brief, sources, confidence |
| 2. Competitor intelligence | Named competitor positioning/UX/tech | Chromium + Lighthouse + screenshots | Monthly / on request | 1 | Teardown, snapshots, implications |
| 3. Local business discovery | Candidate entities in a geography | Public directories/APIs; HTTP crawl | Daily/weekly batches | 1 | Candidate records, dedupe, provenance |
| 4. Website auditing | Technical/UX audit of a specific site | Lighthouse, axe injection, screenshots, headers | Per lead / on request | 1 | Findings, evidence, opportunity score |
| 5. Creative/design research | Visual and interaction references | Public galleries, design systems, award sites | Weekly | 1 | Moodboards/references with licences |

Lane rules:

- Public pages only; no login, paywall, CAPTCHA or access-control bypass.
- Official APIs are preferred over scraping when terms allow.
- Identify the crawler with a truthful user agent and contact URL (value unresolved).
- Respect `robots.txt`, `Crawl-delay`, terms of service and applicable law.
- Rate limit: proposed 1 request per 2 seconds per domain, ≤50 pages per domain per day.
- Cache responses; avoid duplicate fetches.
- Stop on 403/429 and back off; never rotate identities to evade limits.
- Capture the minimum necessary excerpt; store source URL, retrieval time and hash.
- Creative references are for inspiration only; no copying of protected work.

## 6. Verified browser harness design

Because Playwright cannot run on Android, the supported local path is:

```
1. Launch Chromium headless with a temporary profile and debugging port
   chromium-browser --headless=new --no-sandbox --disable-gpu \
     --disable-dev-shm-usage --remote-debugging-port=<port> \
     --user-data-dir=<temp> about:blank

2. Poll http://127.0.0.1:<port>/json/version until ready.

3. Connect with puppeteer-core:
   puppeteer.connect({ browserURL: 'http://127.0.0.1:<port>' })

4. Per job:
   - create an isolated page/context
   - set viewport and user agent
   - block downloads, popups and file URLs
   - enforce navigation and total timeouts
   - capture DOM, screenshots, headers, console errors
   - close the page

5. Cleanup:
   - close browser
   - kill the process group
   - delete the temporary profile
```

Design constraints:

- **One browser at a time** on Android (memory and CPU).
- Restart the browser after a configured number of jobs to avoid leaks.
- Use a unique temp profile per run; never reuse a logged-in profile.
- Dev runs use `--no-sandbox` because of Termux restrictions. This is only acceptable on the
  isolated development device. Production workers must run Chromium with a sandbox.
- Lighthouse runs against the same manually launched Chromium via `--port`.
- axe-core can be injected from `node_modules` and evaluated in the page. This workaround is
  designed but **not built or verified**.
- No browser job may read local files, credentials or the host filesystem beyond its profile.

## 7. Browser capacity on the current device

| Constraint | Value | Rule |
|---|---|---|
| Available RAM | ~2.7 GB observed | One Chromium, no parallel video jobs |
| Disk free | 48 GB | Clean profiles/screenshots; retention policy |
| CPU | ARM64 mobile | Avoid CPU-heavy video encoding during audits |
| Background limits | Android | Long jobs must be supervised or moved to a worker |
| Network | Mobile/wifi variable | Timeouts and retries; no assumption of stability |
| Playwright | unavailable | Use CDP harness |
| Real GPU | unavailable/software | No real-device performance claims from SwiftShader |

## 8. Compliance and source policy

**Allowed**

- public websites and sitemaps;
- official APIs with valid credentials and terms;
- public directories where terms permit automated access;
- public filings, RSS feeds, documentation and design galleries;
- manual review of a page.

**Not allowed**

- bypassing CAPTCHAs, logins, paywalls or access controls;
- scraping private or personal data at scale;
- ignoring robots.txt or explicit prohibitions;
- evading rate limits with proxy rotation or identity spoofing;
- copying competitor code, copy, imagery or 3D assets;
- presenting directory data as first-party verified fact without corroboration;
- sending outreach from scraped personal data where no lawful basis exists.

Every research record must include: source URL, source type, retrieval date, HTTP status, content
hash, confidence, licence/usage note and duplicate status. See `RESEARCH_AND_CLIENT_DISCOVERY.md`.

## 9. Tool health checks

Proposed scheduled probes, recorded in a `tool_health` table:

| Probe | Method | Failure threshold |
|---|---|---|
| Chromium launch | `--dump-dom` smoke page | 2 consecutive failures |
| CDP connect | `/json/version` + page eval | 2 consecutive failures |
| WebGL availability | Canvas context probe | 3 consecutive failures |
| Lighthouse | Audit a controlled page | 2 consecutive failures |
| HTTP crawler | Fetch a controlled page | 2 consecutive failures |
| SQLite write/FTS | Insert + query | Any failure |
| Storage write/read | Temp file round-trip | Any failure |
| AI provider auth | Minimal authenticated request (when configured) | 1 failure (cost-aware) |
| Email provider | Authenticated ping (when configured) | 1 failure |
| Backup freshness | Last successful backup age | > 26 hours |

Alerts go to the owner dashboard and email (when configured). A failed tool does not silently
degrade to "no data"; the run is marked partial or failed.

## 10. Missing tools and external dependencies

| Need | Status | Decision |
|---|---|---|
| Repeatable TypeScript type-check/build | Resolved locally; CI unrun | TypeScript `5.9.3` exact + `next build --webpack` verified on Android; Linux CI remains authoritative (ADR-009) |
| Playwright E2E | Blocked locally | Run in Linux CI; keep CDP harness for local smoke tests |
| Accessibility runner | Partial | Inject axe via CDP; manual testing; Linux axe later |
| Visual regression | Missing | CDP screenshots + diff tool later |
| Email delivery | Missing | Select provider; configure SPF/DKIM/DMARC |
| Payments/e-signature | Missing | Select provider; manual tracking until then |
| Malware scanning | Missing | Quarantine + manual review; add scanner before scale |
| 3D asset optimisation | Missing | Add glTF/Draco/KTX2 pipeline before production 3D |
| Error tracking/uptime | Missing | Select privacy-appropriate service |
| CI/CD | Partial | Git repo and workflow exist; Linux runner not configured or executed |
| Managed database/storage | Missing | Provision for production |
| Secrets manager | Missing | Environment files now; managed secret store for production |

## 11. Upgrade path

1. **Phase 1:** establish repository, Linux CI, TypeScript strategy, tool-health probes.
2. **Phase 2:** add E2E/a11y in Linux CI (Playwright can run there), keep CDP for local.
3. **Phase 3:** add 3D asset pipeline and device-lab testing.
4. **Phase 7–8:** move research/audit jobs to a Linux worker with sandboxed Chromium and queue.
5. **Production:** managed database, object storage, email, monitoring and backups; phone becomes a
   client and review device.

## 12. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| T1 | Local TypeScript strategy: pin 5.x or CI-only | Engineering | 1 |
| T2 | CI provider and runner | Owner | 1 |
| T3 | Whether to use Browserbase at all | Owner | 8 |
| T4 | Permitted source list and API providers | Owner + legal | 8 |
| T5 | Crawler identity/contact user agent | Owner | 8 |
| T6 | Rate-limit and retention values | Owner | 8 |
| T7 | 3D asset pipeline tooling | 3D lead | 3 |
| T8 | Malware scanning approach | Security | 4 |
| T9 | Production worker host | Owner | 8 |
| T10 | Email/payment/error-tracking vendors | Owner | 2–6 |
