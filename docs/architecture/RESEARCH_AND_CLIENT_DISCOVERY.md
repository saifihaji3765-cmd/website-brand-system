# Research and Client Discovery

| Field | Value |
|---|---|
| Document ID | ARCH-06 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Related | `TOOL_AND_BROWSER_ARCHITECTURE.md`, `CRM_AND_CLIENT_RELATIONS.md`, `AGENT_ARCHITECTURE.md` |
| Legal basis / jurisdiction | **UNRESOLVED** |

> Research exists to find genuine fit and evidence-backed opportunities — not to mass-harvest
> personal data or bypass access controls. Every finding must be traceable to a source and date.

---

## 1. Objectives

1. Understand demand for website and 3D web services in target markets.
2. Identify businesses whose current website creates a credible improvement opportunity.
3. Understand competitors' positioning, craft and technology without copying.
4. Produce audits that are reproducible and useful in a sales conversation.
5. Maintain a defensible evidence trail for every claim used internally or externally.
6. Respect source terms, privacy, rate limits and applicable law.

## 2. Operating principles

- **Public by default.** If access requires login, payment, CAPTCHA solving or circumvention, it
  is out of scope.
- **First-party over secondary.** Official company sites and registries outrank directories.
- **Evidence over opinion.** A finding without a screenshot, header, metric or direct quote is a
  hypothesis.
- **Date everything.** Trends, prices and technologies change; stale evidence is labelled.
- **Minimum data.** Collect business context, not personal profiles. Do not collect special
  category data.
- **No dark patterns.** No fake urgency, misrepresented audits or inflated severity to sell work.
- **No copying.** Research informs original work; competitor assets and copy are not reused.

## 3. Source taxonomy

| Source class | Examples | Allowed use | Cautions |
|---|---|---|---|
| First-party websites | Homepage, services, about, sitemap | Positioning, UX, tech, audit | Public pages only; no login |
| Official registries | Company registries, licence databases | Entity verification | Jurisdiction-specific access rules |
| Mapping/places APIs | Official geocoding/places APIs | Local discovery, location | Paid/credentialed; terms restrict caching |
| Public directories | Trade associations, chambers, curated lists | Candidate discovery | Terms may forbid scraping; verify |
| Search results | General web search, news | Discovery, trend signals | API terms; no rank scraping at scale |
| Industry reports | Public research, government data | Market context | Check licence and date |
| Review sites | Public business reviews | Sentiment/trust signals | Terms, bias, no personal data misuse |
| Job postings | Public careers pages | Technology/capability signals | Do not infer sensitive traits |
| Design galleries | Award sites, design systems | Creative reference | Licence; inspiration only |
| Competitor sites | Public pages, sitemaps | Teardown | No asset copying or deceptive comparison |
| Public filings/press | News, announcements | Business context | Verify recency and source quality |

Prohibited sources and methods:

- authenticated areas, paywalled content, private databases, leaked data;
- CAPTCHA solving, fingerprint spoofing, proxy rotation to evade limits;
- scraping personal profiles or contact lists at scale;
- bypassing robots.txt, terms of service or technical restrictions;
- purchasing scraped personal data without a lawful basis assessment;
- impersonating a customer, competitor or authority.

## 4. Research programs

| Program | Question | Output | Cadence | Primary agent |
|---|---|---|---|---|
| Market demand | What website/3D needs are growing in target segments? | Demand brief with sources and confidence | Monthly | A02 |
| Website & 3D trends | Which patterns are becoming expectations rather than novelty? | Trend brief + implications | Monthly | A02 |
| Competitor intelligence | How do named competitors position, structure and perform? | Teardown + evidence snapshots | Quarterly / on request | A04 |
| Local discovery | Which businesses in a geography fit the service levels? | Candidate entity list, deduped | Weekly batch | A03 |
| International discovery | Which businesses in other regions/markets fit? | Candidate list with region/legal notes | Monthly | A03/A02 |
| Website opportunity audit | What specific, evidence-backed improvements exist? | Audit + opportunity score | Per lead | A05 |
| Pricing intelligence | What public price/scope signals exist? | Internal banding notes | Quarterly | A02/A08 |
| Technology evaluation | Which tools are viable, secure and maintainable? | Tool evaluation memo | Per need | A12 |

### 4.1 Market demand

Signals: search interest where a permitted API exists, public procurement notices, industry
reports, hiring patterns, technology adoption, local business growth, regulatory changes affecting
websites (accessibility, privacy, cookies).

Output must separate: **observed signal**, **interpretation**, **recommendation**, **confidence**.

### 4.2 Website and 3D trends

Track: mobile-first interaction, performance expectations, accessibility regulation, design
patterns, WebGL/WebGPU adoption, 3D commerce/product explorers, motion preferences, AI-assisted
content disclosure.

Do not recommend a trend merely because it is visible. Assess fit, cost, performance and
accessibility impact.

### 4.3 Competitor intelligence

Per competitor capture: positioning, service levels, pricing presentation (public only), work
quality, case-study structure, technology signals, performance, accessibility, 3D use, trust
signals, calls to action, content depth.

Comparisons must be factual and dated. Public comparative claims require owner/legal review.

### 4.4 Local business discovery

Inputs: geography, category, exclusion list, permitted sources, language.

Process: source query → entity extraction → normalise name/domain/address/phone → dedupe →
verify website → record provenance → hand to audit.

Do not enrich with personal email addresses unless a lawful basis and source are documented.
Business contact routes may be recorded, but outreach still requires approval.

### 4.5 International discovery

Additional considerations: language, local registries, currency, tax, privacy regime, email
consent rules, time zone, cultural design expectations, payment methods, hosting latency.

Do not assume one jurisdiction's outreach rules apply globally. Flag the applicable regime in the
lead record and block outreach until reviewed.

### 4.6 Pricing intelligence

Record public price signals with: scope, currency, tax treatment, date, source, what is included,
what is excluded. Convert only for internal comparison and label the rate/date. Never present a
competitor's price as the market price or use it to pressure a client.

### 4.7 Technology evaluation

Criteria: Android/CI compatibility, license, security posture, maintenance activity, cost,
lock-in, data residency, accessibility impact, operational burden. A tool is "verified" only after
a representative workload runs.

## 5. Website audit rubric

Versioned rubric (`web_audit_v1`). Each category scored 0–5 with anchors and evidence.

| # | Category | Checks | Evidence |
|---|---|---|---|
| 1 | First impression & positioning | Clear offer, audience, differentiation, trust above the fold | Screenshot (mobile + desktop) |
| 2 | Mobile UX | Tap targets, viewport, sticky elements, horizontal scroll, form usability | Screenshots, DOM |
| 3 | Navigation & IA | Findability, menu behaviour, breadcrumbs, dead ends | Page map, screenshots |
| 4 | Content & trust | Specific copy, proof, contact details, legal pages, freshness | Quotes, links |
| 5 | Conversion path | CTA clarity, form friction, confirmation, alternatives | Flow notes, screenshots |
| 6 | Performance | LCP/INP/CLS lab, page weight, requests, third parties | Lighthouse JSON |
| 7 | Technical SEO | Title/meta, headings, canonical, sitemap, robots, structured data, indexability | Crawl + HTML |
| 8 | Accessibility | axe violations, keyboard path, contrast, labels, motion | axe JSON + manual notes |
| 9 | Security & privacy | HTTPS, headers, mixed content, cookie behaviour, privacy notice | Headers, screenshots |
| 10 | Technology & maintainability | CMS/framework signals, script bloat, outdated libraries, 3D stack | Public signals only |
| 11 | 3D/immersive (if present) | Purpose, fallback, controls, load size, reduced motion | Screenshots, metrics |

Scoring anchors: 0 absent/broken, 1 major failure, 2 weak, 3 adequate, 4 strong, 5 exemplary with
evidence. A score without evidence is invalid.

## 6. Opportunity and lead handoff

### 6.1 Opportunity score (proposed, 0–100)

| Factor | Weight | Definition |
|---|---|---|
| Business impact | 30 | Likely effect on enquiries, credibility or conversion |
| Need severity | 25 | How broken/outdated the current site is |
| Evidence confidence | 20 | Quality and recency of supporting evidence |
| Reach/segment fit | 15 | Match with target segments and service levels |
| Strategic fit | 10 | Learning value, portfolio value, referral potential |

Effort is recorded separately (S/M/L) and shown to the owner; it is **not** folded into the score
because doing so hides hard-but-valuable opportunities.

Recommendation bands (proposed): ≥60 pursue; 40–59 research/audit further; <40 monitor or
disqualify. Any legal/ethical disqualifier overrides the score.

### 6.2 Handoff to CRM

`A03 discovery → A05 audit → A06 qualification → CRM lead (scoped)`. The CRM record links to
audit evidence and states confidence. Outreach occurs through `A07` inside the communication policy;
no per-lead owner approval for lawful, routine contact.

## 7. Evidence model

Each evidence record contains:

| Field | Required | Notes |
|---|---|---|
| `evidence_id` | Yes | Immutable identifier |
| `research_run_id` | Yes | Links to the run |
| `source_url` | Yes | Canonical URL |
| `source_type` | Yes | First-party, registry, directory, report, etc. |
| `retrieved_at` | Yes | UTC timestamp |
| `http_status` | Yes | Or "not applicable" for manual evidence |
| `content_hash` | Yes | Detect change/duplication |
| `excerpt` | Yes | Minimum necessary |
| `screenshot_path` | Optional | Stored privately with hash |
| `metric_payload` | Optional | Lighthouse/axe JSON |
| `licence_note` | Yes | Usage constraints |
| `confidence` | Yes | 0.0–1.0 |
| `duplicate_of` | Optional | Evidence/entity dedupe |
| `review_status` | Yes | unreviewed / accepted / rejected |
| `created_by` | Yes | Agent or human |

### Confidence rubric

| Confidence | Basis |
|---|---|
| 0.90–1.00 | Official first-party or authoritative registry, directly observed |
| 0.70–0.89 | Reputable secondary source or corroborated directory data |
| 0.50–0.69 | Single directory/indirect signal |
| 0.30–0.49 | Inference from partial evidence; must be labelled |
| <0.30 | Hypothesis; not usable for outreach or public claims |

### Deduplication

Normalise: domain (lowercase, strip `www`, protocol, trailing slash), business name (case,
punctuation, legal suffixes), phone, address, and location. Merge only with evidence; retain aliases
and source links. Ambiguous matches require independent review. Duplicate records are linked, not
silently deleted.

## 8. Research run lifecycle

```
requested → scoped → scheduled → collecting → evidence review → synthesised
→ QA → published (internal) → consumed → archived/expired
```

Rules:

- A run has a written objective, source allowlist, rate limits, budget, timeout and stop
  conditions.
- Collection stops on blocks, unexpected login walls or abnormal response patterns.
- An independent reviewer reviews low-confidence or reputationally sensitive findings; routine
  evidence-backed research proceeds inside policy.
- Published research is versioned; superseded research is marked, not overwritten.
- Evidence retention is time-boxed (proposal: 180 days) with legal/contractual exceptions.

## 9. Data model references

Tables: `research_runs`, `research_sources`, `research_evidence`, `research_findings`,
`competitors`, `competitor_snapshots`, `website_audits`, `audit_findings`, `opportunities`,
`lead_sources`, `suppression_list`. See `DATABASE_AND_STORAGE.md`.

## 10. Scheduling and rate limits (proposed)

| Control | Proposal |
|---|---|
| Per-domain request rate | 1 request / 2 seconds |
| Per-domain daily pages | ≤ 50 |
| Audit pages per site | Homepage + up to 3 key pages |
| Browser concurrency | 1 on Android; 2–4 on a production worker |
| Job timeout | 180 s per page audit; 15 min per research batch |
| Retry policy | 2 retries, exponential backoff, no retry on 403/401 |
| Cost cap | Per-run and per-day caps; owner override |
| Quiet hours | Respect the target site's timezone if a crawl-delay implies it |

## 11. Outreach preparation boundary

Research may produce a **draft** with:

- a specific, evidence-backed observation (not "your site is bad");
- why it matters to the business;
- a relevant example or service level;
- a low-pressure invitation;
- accurate sender identity and opt-out route.

Research may not:

- send messages;
- infer sensitive personal traits;
- fabricate familiarity or claim a prior relationship;
- use deceptive subject lines or fake replies;
- contact addresses from prohibited sources.

All sending is approval-gated (see `CRM_AND_CLIENT_RELATIONS.md`).

## 12. Quality controls

- **Evidence completeness:** every finding has a source and date.
- **Reproducibility:** audits can be re-run with the same rubric and produce comparable results.
- **Spot checks:** a human re-checks a sample of findings each week.
- **False-positive review:** audits that overstate severity are corrected and the rubric tuned.
- **Source compliance:** random checks of robots/terms adherence.
- **Freshness:** stale evidence is flagged before use in outreach.
- **Bias check:** local discovery must not systematically exclude businesses based on protected
  characteristics or proxies.

## 13. Metrics

| Metric | Definition | Target (proposed) |
|---|---|---|
| Evidence completeness | Findings with source + date / total findings | 100% |
| Audit reproducibility | Re-run agreement on severity | ≥ 85% |
| Duplicate rate | Merged duplicates / candidates | < 5% after dedupe |
| Qualified lead rate | Qualified / audited | Track, no target initially |
| Outreach approval rate | Approved / drafted | ≥ 70% after calibration |
| Opt-out/complaint rate | Opt-outs / sends | < 1% and investigate any complaint |
| Cost per qualified lead | Research + audit cost / qualified leads | Track against budget |
| Source compliance incidents | Confirmed violations | 0 |

## 14. Legal and compliance checklist

Before any research or outreach program:

- [ ] Target jurisdictions identified (privacy, electronic marketing, contract).
- [ ] Lawful basis documented for business-contact processing.
- [ ] Source terms and robots policies reviewed.
- [ ] Retention period and deletion method defined.
- [ ] Suppression/opt-out process implemented.
- [ ] Sender identity and postal address available where required.
- [ ] Data-subject request path documented.
- [ ] No special-category or children's data collected.
- [ ] Vendor/data-processor agreements in place where needed.
- [ ] Audit trail of consent/source retained.

If any item is unresolved, outreach is blocked. Research for internal market understanding may
still proceed where lawful.

## 15. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| R1 | Target geographies and languages | Owner | 1 |
| R2 | Allowed source/API list | Owner + legal | 8 |
| R3 | Lawful basis for B2B outreach per region | Owner + legal | 6 |
| R4 | Crawler user agent and contact | Owner | 8 |
| R5 | Evidence retention period | Owner + legal | 8 |
| R6 | Opportunity score calibration | Owner + sales | 8 |
| R7 | Whether to purchase licensed market data | Owner | 8 |
| R8 | Human review capacity for research | Owner | 8 |
| R9 | Public pricing-intelligence policy | Owner | 6 |
| R10 | International expansion sequence | Owner | 8 |
