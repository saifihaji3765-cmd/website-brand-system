# QA and Delivery

| Field | Value |
|---|---|
| Document ID | ARCH-12 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Independence rule | The builder cannot verify or authorize its own final work |
| Operating model | Independent QA authorizes routine release; owner only for policy-defined high-risk waivers |
| Verified tooling | Lighthouse (workaround), Linkinator, Puppeteer/CDP, WebGL smoke, SQLite, media CLIs |

---

## 1. QA principles

1. **Independent verification.** A17 QA and A18 Security are separate from build.
2. **Risk-based.** Test the journeys that carry money, trust, data or accessibility risk first.
3. **Evidence, not opinion.** Every pass/fail has a screenshot, metric, log or test result.
4. **Test the fallback.** No-WebGL, reduced motion, slow network, small screen and error states are
   part of the product.
5. **Automate the repeatable.** Manual effort focuses on judgement and experience quality.
6. **Block on criticals.** A known critical/high defect cannot be waived by the builder.
7. **No performance claims without measurement.** SwiftShader results are not device performance.
8. **Release is reversible.** QA verifies the rollback path, not only the happy path.

## 2. Verified QA toolchain

| Tool | Status | Use | Limitation |
|---|---|---|---|
| Lighthouse 13.6 | **Verified with workaround** | Performance/accessibility/SEO lab audits | Must launch Chromium manually and pass `--port`; auto-launch fails |
| Linkinator 8.1 | **Verified** | Broken-link scanning | External sites may block/rate-limit |
| Puppeteer Core 25.19 + CDP | **Verified** | DOM checks, screenshots, form smoke tests | No Playwright runner; one browser at a time |
| Chromium 158 headless | **Verified** | Rendering | Software GPU; no real-device perf |
| WebGL2 (SwiftShader) | **Verified** | 3D smoke test | Not representative of GPU performance |
| Vitest 5.1 | **CLI verified; tests unverified** | Unit/integration | No suite yet |
| Playwright | **Blocked** | E2E, a11y runner | Android unsupported; use Linux CI |
| axe-core via Playwright | **Blocked** | Automated a11y | Inject axe via CDP (not built) or run on Linux |
| Visual diff | **Missing** | Regression screenshots | Need a diff tool |
| Device/browser lab | **Missing** | Cross-browser/device | Only local Chromium today |
| Load testing | **Missing** | Capacity | Not needed before launch scale |
| SAST/secret scanning | **Missing** | Code security | Manual review + CI tools later |

## 3. Test strategy

Use a pragmatic pyramid adapted to the available runtime:

```
        Manual exploratory / usability / device lab
      ───────────────────────────────────────────────
        E2E critical journeys (CDP now, Playwright in CI)
      ───────────────────────────────────────────────
        Integration: API, DB, auth, uploads, jobs
      ───────────────────────────────────────────────
        Unit: domain logic, validation, state machines, pricing rules
```

Critical journeys to automate first:

1. intake submit with conditional questions and uploads;
2. auth login/reset and project scope isolation;
3. proposal view/approval recording;
4. revision request/approval;
5. ticket creation and status;
6. chatbot refusal/escalation (when built);
7. 3D fallback and reduced-motion path;
8. contact form and notifications.

## 4. Test types

| Type | Scope | Tool | Evidence | Gate |
|---|---|---|---|---|
| Unit | Domain rules, validation, state transitions, pricing calculations | Vitest | Test report, coverage | No failing tests |
| Integration | API + DB + auth scoping, jobs, uploads | Vitest + test DB | Test report, fixtures | No failing critical tests |
| Contract | Provider adapters (email, payments, AI) | Mocked contracts | Contract tests | Adapter compatibility |
| E2E | Critical user journeys | CDP harness now; Playwright in Linux CI | Screenshots, traces where available | Journey passes |
| Accessibility | Automated + manual | axe injection/Linux, keyboard, TalkBack | axe JSON, checklist, screenshots | No critical/serious a11y issues |
| Performance | Marketing/portal/3D | Lighthouse, CDP metrics | Lighthouse JSON, timings | Budgets met or waiver |
| SEO | Metadata, indexability, structured data | Crawl + Lighthouse | Report, screenshots | No blocking issues |
| Links | Internal/external links | Linkinator | Output | No broken internal links |
| Visual regression | Key pages/components | Screenshots + diff (missing) | Baseline/diff images | No unexpected change |
| Cross-browser/device | Chrome/Safari/Firefox, iOS/Android | External lab (missing) | Device matrix results | Agreed matrix pass |
| Content | Copy, claims, legal, alt text | Human review | Checklist | No unverified claim |
| Security | Threat/control review | A18 + manual + dependency audit | Findings report | No open critical/high |
| 3D | Load, fallback, controls, perf tiers | Chromium + device lab | FPS/load report, screenshots | Checklist pass |
| Load | API/hosting capacity | Missing | — | Before scale |
| Backup/restore | Recovery | Drill | Restore report | RPO/RTO met |
| Email/payment flows | When providers exist | Provider sandbox | Transaction logs | End-to-end pass |

## 5. Accessibility testing protocol

Automated:

- inject axe-core into the page via CDP (planned) or run axe with Playwright on Linux CI;
- capture violations by impact, with selectors and screenshots;
- treat serious/critical as release blockers unless a documented, approved exception exists.

Manual (required for each release):

- keyboard-only pass through primary journeys (focus order, traps, skip links, overlays);
- screen reader pass with at least one mobile reader (TalkBack on Android) and one desktop reader
  (NVDA/VoiceOver) when available;
- 200% zoom and 320 px reflow;
- reduced-motion mode;
- high-contrast/forced-colours where available;
- form labels, errors, suggestions and status announcements;
- captions/transcripts;
- 3D alternative content and exit path;
- target sizes and drag alternatives;
- authentication without cognitive tests;
- consistent help location.

Known limitations must be documented in the accessibility statement; they are not silently ignored.

## 6. Performance testing protocol

1. Build production mode (Linux CI if Android build remains blocked).
2. Serve over HTTP locally or use staging.
3. Launch Chromium manually with a temporary profile.
4. Run Lighthouse with mobile emulation and `--port`; save JSON.
5. Test cold cache and a throttled profile; record device/network assumptions.
6. Check LCP, INP (lab proxy), CLS, TBT, page weight and request count.
7. For 3D: measure load size, time to first frame, sustained frame rate, memory and fallback path.
8. Record results with build SHA, environment and date.

**Never** present SwiftShader frame rates as real-device performance. Real-device claims require a
device lab or verified field data.

## 7. Visual regression (planned)

- Capture baseline screenshots at agreed viewports for key pages/components/states.
- Store with build SHA, browser version and viewport metadata.
- Diff with a pixel/structural tool (missing).
- Review intentional changes; update baselines only with approval.
- Do not use visual diffing as a substitute for accessibility or functional tests.

## 8. Cross-browser and device testing

Current local capability: Chromium only. This is insufficient for a premium public site.

Proposed matrix (minimum):

| Class | Examples | Priority |
|---|---|---|
| Mobile Safari (iOS) | Current + previous major | High |
| Chrome Android | Mid-tier and low-tier device | High |
| Desktop Chrome/Edge | Current | High |
| Desktop Safari | Current | Medium |
| Firefox | Current | Medium |
| Reduced-motion / no-WebGL | Emulated + real | High |
| Slow network | Throttled | High |

Until an external device lab is available, claims about cross-browser performance are limited and
must be stated honestly.

## 9. 3D QA checklist

- [ ] Scene loads after content; no blocking of navigation/CTA.
- [ ] Loading progress is real; cancel/exit works.
- [ ] No-WebGL fallback shows equivalent information and CTA.
- [ ] Reduced-motion mode works (no forced camera movement).
- [ ] Keyboard and touch controls work; focus is visible and managed.
- [ ] Screen reader summary and equivalent 2D content exist.
- [ ] Audio is off by default and controllable.
- [ ] Pauses when tab hidden/off-screen; resumes correctly.
- [ ] Handles WebGL context loss and asset load failure.
- [ ] DPR/quality tiers work; low-power mode reduces cost.
- [ ] No seizure-inducing flashing; motion warnings where needed.
- [ ] Frame rate/load size meet the agreed budget on reference devices.
- [ ] Memory does not grow across navigation.
- [ ] 3D asset licences recorded.

## 10. Security QA

Security review is independent (A18) and covers the checklist in
`SECURITY_AND_APPROVALS.md` §18. QA verifies that security fixes are actually deployed and that
critical flows (auth, uploads, approvals, scoping) behave as specified.

## 11. Defect severity and triage

| Severity | Definition | Release impact |
|---|---|---|
| S1 Critical | Data loss/leak, security breach, complete outage, payment/contract error, inaccessible critical journey | Blocks release; immediate escalation |
| S2 High | Core journey broken or major a11y/perf failure with no workaround | Blocks release unless a policy-defined, documented waiver is accepted |
| S3 Medium | Degraded behaviour with workaround, moderate a11y issue | Fix before release where feasible; policy decides |
| S4 Low | Cosmetic, minor content, non-blocking polish | May defer under deployment policy |

Triage records: severity, impact, reproduction, evidence, owner, target, status, waiver reason.
The builder cannot downgrade a severity; QA and, where policy requires, the owner must agree.

## 12. Release gates and sign-off

| Gate | Required evidence | Approver |
|---|---|---|
| Scope complete | Acceptance criteria checked | A17 |
| Functional QA | Test report, no S1/S2 | A17 |
| Accessibility | axe + manual checklist | A17 |
| Performance | Lighthouse JSON vs budgets | A17/A16 |
| Security | Findings/remediation report | A18 |
| Content/claims | Claim and proof review | A17/A09; new comparative/outcome claims escalate |
| Customer approval | Written approval of version/hash | Client |
| Deployment readiness | Backup, rollback, monitoring, policy check | A17 + A14 |
| Post-deploy smoke | Production checklist | A17 |

No single agent can complete all gates. Independent QA authorizes routine release on recorded
evidence; A18 signs off high-risk changes; either can block. The owner is involved only for
policy-defined high-risk exceptions, legal/account actions or payment authorization.

## 13. UAT and customer approval

- Provide a staging/preview URL with test credentials if needed.
- Give a short, specific review guide (what to check, what is out of scope).
- Capture feedback in the portal or a structured form.
- Classify feedback as included, change order or out of scope.
- Record approval against the exact version/hash; verbal approval is transcribed and confirmed.
- Silence is not approval; follow the approved approval policy.

## 14. Deployment verification

Post-deploy checklist:

- [ ] Homepage and key pages return 200 over HTTPS.
- [ ] TLS certificate valid; HSTS/headers present.
- [ ] Redirects (www, trailing slash, legacy URLs) correct.
- [ ] Forms submit; notifications arrive (when configured).
- [ ] Auth login/reset works; portal scope correct.
- [ ] Uploads validate and download safely.
- [ ] Analytics/consent fire correctly.
- [ ] Sitemap/robots correct; no staging indexation.
- [ ] 404/500 pages work.
- [ ] 3D loads/falls back; reduced motion respected.
- [ ] Monitoring/alerting active.
- [ ] Rollback command/previous artefact available.

## 15. Delivery

Delivery pack and handover requirements are defined in `WEBSITE_PRODUCTION_PIPELINE.md` §13.
Delivery is not complete until access is transferred securely, the customer accepts, and support
ownership is clear.

## 16. Post-launch

- Hypercare window: monitor errors, uptime, Core Web Vitals and support tickets.
- Compare outcomes with agreed success measures where measurement exists.
- Log regressions and schedule fixes.
- Confirm backups and monitoring post-launch.
- Request feedback and, separately, testimonial consent.
- Transition to care plan/support per contract.

## 17. Evidence storage

Store per release:

- build SHA and environment;
- test reports and command output;
- Lighthouse/axe JSON;
- link-check output;
- screenshots for key states;
- manual a11y checklist;
- security report;
- customer approval record;
- deployment and smoke-test log;
- known limitations/waivers.

Evidence is linked to the project and retained per policy.

## 18. Metrics

| Metric | Definition |
|---|---|
| First-pass QA rate | Releases passing without S1/S2 |
| Defect escape rate | Issues found after release / total |
| A11y violation count | Serious/critical per release |
| Performance budget pass rate | Releases meeting budgets |
| Flaky test rate | Intermittent failures |
| Verification time | Build ready to QA verdict |
| Reopen rate | Tickets reopened after resolution |
| Rollback rate | Deployments rolled back |

## 19. Acceptance criteria

- [ ] QA is independent of build and has blocking authority.
- [ ] Critical journeys have automated or scripted verification.
- [ ] Accessibility and performance have measured evidence.
- [ ] 3D fallback and reduced motion are tested.
- [ ] No S1/S2 defect ships without a documented, policy-compliant waiver.
- [ ] An independent verifier, not the fix author, authorizes routine release.
- [ ] Customer approval identifies the version.
- [ ] Post-deploy smoke and rollback are verified.
- [ ] Evidence is stored and linked.
- [ ] Known limitations are disclosed.

## 20. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| Q1 | Local E2E/CDP harness scope | Engineering | 2 |
| Q2 | Linux CI Playwright adoption | Engineering | 1 |
| Q3 | Visual diff tool | Engineering | 8 |
| Q4 | External device lab/provider | Owner | 3 |
| Q5 | External accessibility audit | Owner | 2 |
| Q6 | Load-testing need and provider | Owner | 8 |
| Q7 | QA evidence retention | Owner | 1 |
| Q8 | Test-data policy (synthetic only?) | Security | 1 |
| Q9 | Waiver authority and documentation | Owner | 2 |
| Q10 | Support/QA response targets | Owner | 5 |
