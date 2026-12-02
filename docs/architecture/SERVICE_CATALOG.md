# Service Catalog

| Field | Value |
|---|---|
| Document ID | ARCH-02 |
| Version | 1.0 — Phase 0 |
| Date | 2026-12-02 |
| Status | Draft for owner review. Scope baselines are proposals; prices are intentionally absent. |
| Locked | Five service levels and their exact names |
| Currency / rate card | **UNRESOLVED** (U3) |

> **No final prices are defined in this document.** Pricing methodology is defined; numbers require
> an approved rate card, cost model and tax position. Do not publish "from" prices until that
> approval exists.

---

## 1. The five locked levels

| # | Level | Code | Primary outcome | Relative complexity |
|---|---|---|---|---|
| 1 | Essential Website | L1 / ESS | Credible, fast, accessible presence | Low |
| 2 | Signature Website | L2 / SIG | Distinctive custom brand experience | Medium |
| 3 | 3D Experience — Core | L3 / 3DC | One purposeful 3D signature moment | Medium–High |
| 4 | 3D Experience — Advanced | L4 / 3DA | Multi-scene narrative or product exploration | High |
| 5 | Immersive Full 3D | L5 / IMM | The website itself is a navigable 3D experience | Very High |

These names are locked. Descriptions below define a **baseline scope** that may be tailored in a
proposal; they may not be used to rename, merge or replace the levels.

## 2. Scope boundaries common to all levels

Included by default (unless explicitly excluded in a proposal):

- responsive implementation for agreed breakpoints;
- semantic HTML, keyboard access and WCAG 2.2 AA target;
- performance budget and measured QA on agreed reference profiles;
- basic technical SEO (metadata, sitemap, robots, canonical, structured data where appropriate);
- privacy-respecting analytics setup (provider unresolved);
- deployment to the agreed environment;
- handover documentation;
- a defined post-launch support window (duration unresolved).

Excluded by default:

- brand naming, logo design and full brand identity systems;
- large-scale copywriting, photography, video or 3D asset production not listed in the proposal;
- ongoing SEO campaigns, advertising, social media or content marketing;
- e-commerce, booking engines, membership systems or custom web applications unless scoped;
- AR/VR, multiplayer 3D, native mobile apps or game development;
- legal, privacy or accessibility certification by a third party;
- third-party licence, hosting, domain, stock, font or API fees;
- content entry beyond the agreed volume;
- emergency support outside an agreed care plan.

Any expansion into these areas requires a written scope change and must still fit the website
specialization. If it does not, decline the work.

## 3. Level 1 — Essential Website

**Purpose:** a professional, reliable website that establishes credibility and converts enquiries
without unnecessary complexity.

**Suitable for**

- new or small businesses that need a credible presence;
- businesses replacing an outdated or broken site;
- clients with content ready and a clear, modest page structure;
- projects where speed, clarity and accessibility matter more than bespoke interaction.

**Not suitable for**

- brands needing a distinctive art-directed identity;
- multi-scene 3D or product exploration;
- complex integrations, commerce or authenticated areas;
- projects with no content owner or unresolved business model.

**Baseline scope (proposed)**

- up to 6 core pages (for example: home, services, about, contact, legal);
- one reusable page system with responsive layouts;
- contact form with server-side validation and spam controls;
- accessible navigation, footer and content components;
- basic on-page SEO and metadata;
- analytics and consent integration (provider unresolved);
- image optimisation and performance budget;
- deployment and handover;
- short post-launch support window.

**Technical complexity:** Low. Main risks are content readiness, form deliverability and hosting
configuration.

**Deliverables**

1. Approved sitemap and page outline.
2. Responsive design for agreed pages.
3. Implemented, tested site.
4. Accessibility and performance report.
5. Deployment and handover notes.
6. Support-window terms.

**Exclusions:** custom illustration, 3D, CMS unless added, copywriting beyond light editing,
photography, integrations, multilingual, commerce.

**Pricing drivers:** page count, content readiness, design revisions, form complexity, hosting,
copy support, timeline pressure.

## 4. Level 2 — Signature Website

**Purpose:** a custom, art-directed website that makes the business feel established and
distinctive, with a coherent design system rather than a template.

**Suitable for**

- professional services and premium local businesses;
- brands with a clear identity that needs a stronger digital expression;
- organisations with 8–15 pages of substantive content;
- clients who value editorial layout, typography and controlled motion.

**Not suitable for**

- projects with no approved brand direction and no budget for discovery;
- clients expecting 3D at this level;
- large content migrations without a separate content workstream;
- commerce or app-like functionality.

**Baseline scope (proposed)**

- discovery workshop and creative direction;
- up to 12 pages using a documented design system;
- custom responsive layouts and components;
- typography, colour and spacing tokens;
- purposeful 2D motion (UI transitions, reveal sequences);
- CMS optional (provider and cost unresolved);
- advanced on-page SEO and structured data;
- one standard integration (for example analytics, CRM form routing or a booking link) where
  credentials and APIs permit;
- accessibility and performance QA;
- training/handover session;
- post-launch support window.

**Technical complexity:** Medium. Risks are art-direction approval cycles, CMS choice, content
volume and integration constraints.

**Deliverables**

1. Discovery notes and creative direction.
2. Sitemap, wireframes and content model.
3. Design system and page designs.
4. Implemented site with CMS if scoped.
5. QA reports (accessibility, performance, links).
6. Editor/handover documentation.
7. Support-window terms.

**Exclusions:** 3D scenes, custom web apps, commerce, multilingual, large-scale copywriting,
photography/video production.

**Pricing drivers:** page count, design uniqueness, motion complexity, CMS, integrations, content
support, revision rounds, timeline.

## 5. Level 3 — 3D Experience — Core

**Purpose:** add one deliberate, high-quality 3D moment that elevates the brand's entry or a key
product story — without turning the whole site into a 3D application.

**Suitable for**

- brands that already have (or are commissioning) a strong visual identity;
- launches where a memorable first impression matters;
- product or spatial stories that benefit from one interactive scene;
- clients who accept a performance budget, fallback path and device limitations.

**Not suitable for**

- clients expecting 3D on every page;
- projects with no suitable 3D assets, budget for asset creation or approval capacity;
- low-end-device-only audiences without accepting a reduced experience;
- use cases requiring multiplayer, real-time data or game mechanics.

**Baseline scope (proposed)**

- everything in Signature-level website scope for the agreed page count;
- one hero 3D scene or one focused interactive object;
- art direction for the scene, lighting and materials;
- React Three Fiber/Three.js implementation with lazy loading;
- asset optimisation (geometry, textures, compression pipeline);
- non-WebGL static/video fallback;
- reduced-motion and keyboard/touch controls;
- loading, error and low-power states;
- performance QA on agreed reference devices;
- documentation of scene controls and asset replacement.

**Technical complexity:** Medium–High. Risks are asset quality, GPU variability, load size,
accessibility of 3D interaction and fallback parity.

**Deliverables**

1. Scene concept and storyboard.
2. 3D art direction and asset list.
3. Implemented scene with controls and fallback.
4. Performance and accessibility report for the 3D path.
5. Asset/handover documentation.
6. Support-window terms.

**Exclusions:** multiple scenes, scroll-driven world navigation, complex configurators with
commerce, custom physics, multiplayer, AR/VR, 3D asset modelling unless scoped.

**Pricing drivers:** scene complexity, custom modelling, shader work, texture/asset pipeline,
interaction design, fallback production, device QA, page count.

## 6. Level 4 — 3D Experience — Advanced

**Purpose:** a multi-scene, narrative 3D experience or a deep interactive product/story explorer
that becomes a core part of the brand's digital identity.

**Suitable for**

- product launches where exploration is central to understanding;
- brands with a strong story and the assets to support multiple scenes;
- clients prepared for longer discovery, asset production and device QA;
- projects with a clear fallback strategy for unsupported devices.

**Not suitable for**

- clients with a short timeline and no asset pipeline;
- projects where 3D is decorative rather than explanatory;
- commerce configurators requiring live pricing/stock unless separately validated;
- teams unable to review and approve scene iterations.

**Baseline scope (proposed)**

- Signature-level site foundation plus 3D-led experience design;
- two to four connected scenes or a scroll-driven narrative;
- interactive exploration (camera, object states or guided hotspots);
- custom shaders/materials where justified;
- advanced lighting and post-processing within budget;
- optional sound design, off by default;
- adaptive quality tiers and fallback variants;
- broader device/browser QA;
- analytics for 3D engagement and fallback usage;
- documentation and handover.

**Technical complexity:** High. Risks are scene count, shader performance, asset weight,
cross-device consistency and content dependency.

**Deliverables**

1. Experience strategy and narrative map.
2. Scene/system design and technical plan.
3. Implemented multi-scene experience.
4. Quality tiers and fallback journey.
5. Performance, accessibility and device QA report.
6. Analytics events for engagement/fallback.
7. Handover documentation.

**Exclusions:** full 3D site navigation, real-time multiplayer, VR/AR, complex commerce,
procedural worlds, native apps.

**Pricing drivers:** scene count, custom modelling/animation, shader complexity, post-processing,
audio, QA matrix, narrative/content work, timeline.

## 7. Level 5 — Immersive Full 3D

**Purpose:** the website is a navigable 3D experience. This is the flagship level for brands whose
digital presence is itself the product story.

**Suitable for**

- flagship launches and campaigns with a substantial production budget;
- brands with a clear spatial concept and high-quality 3D assets;
- clients who accept a longer discovery, production and QA cycle;
- projects with a well-designed fallback experience for accessibility, low power and older
  devices.

**Not suitable for**

- lead-generation sites where speed and direct information access dominate;
- clients without asset production capacity;
- projects requiring game mechanics, VR/AR or real-time multiplayer;
- organisations unable to support ongoing maintenance of a complex experience.

**Baseline scope (proposed)**

- experience strategy, spatial narrative and interaction model;
- persistent 3D navigation or world with multiple zones/scenes;
- custom asset pipeline and optimisation strategy;
- custom shaders, lighting and transitions;
- a complete 2D "guided mode" fallback with equivalent information and conversion paths;
- accessibility strategy for 3D navigation (keyboard, reduced motion, screen-reader alternative);
- performance tiers and device capability detection;
- extensive QA across reference devices;
- analytics for navigation, engagement, fallback and conversion;
- maintenance plan requirement.

**Technical complexity:** Very High. Risks are performance, accessibility, content production,
scope control, device fragmentation and long-term maintenance cost.

**Deliverables**

1. Experience strategy and spatial narrative.
2. Technical architecture and asset pipeline.
3. Full 3D experience plus guided fallback.
4. Performance/accessibility/device QA evidence.
5. Analytics and engagement model.
6. Maintenance and handover plan.
7. Support-window terms.

**Exclusions:** multiplayer, VR/AR, game mechanics, native apps, real-time commerce unless
separately validated and scoped.

**Pricing drivers:** world/scene count, bespoke asset production, shader/engineering complexity,
accessibility/fallback scope, QA matrix, content, maintenance obligation.

## 8. Comparison matrix

| Dimension | L1 Essential | L2 Signature | L3 3D Core | L4 3D Advanced | L5 Immersive |
|---|---|---|---|---|---|
| Typical page range | up to 6 | up to 12 | up to 12 | 12+ / experience-led | Experience-led |
| Custom art direction | Limited | Yes | Yes | Yes | Yes |
| Design system | Basic | Yes | Yes | Extended | Extended |
| 2D motion | Minimal | Purposeful | Purposeful | Advanced | Advanced |
| 3D | No | No | One scene/object | Multi-scene/narrative | Full navigable world |
| Custom shaders | No | No | Optional | Yes | Yes |
| Fallback path | N/A | N/A | Static/video | Multiple tiers | Guided 2D mode |
| Reduced motion | Yes | Yes | Yes | Yes | Yes |
| Device QA matrix | Basic | Standard | 3D-focused | Broad | Extensive |
| CMS | Optional | Optional | Optional | Optional | Optional |
| Integrations | 1 simple | 1 standard | 1–2 | 2+ | Per scope |
| Technical SEO | Basic | Advanced | Advanced | Advanced | Advanced |
| Analytics | Basic | Standard | 3D events | 3D events | Full engagement |
| Handover | Basic | Full | Full + 3D assets | Full + pipeline | Full + maintenance plan |
| Relative effort | Low | Medium | Medium–High | High | Very High |

Page ranges are **baselines**, not entitlements. Final scope is fixed in the proposal.

## 9. Recommendation rules

The public recommendation tool must be transparent, rule-based and non-manipulative. Proposed
logic:

| Signal | Recommendation |
|---|---|
| Needs a credible site; no 3D; content ready | L1 |
| Needs distinct identity/art direction; 2D motion; no 3D | L2 |
| Wants one memorable 3D moment or hero product | L3 |
| Needs multiple scenes, narrative or deep product exploration | L4 |
| The experience itself is the brand/product story | L5 |
| Unsure, or requirements conflict | Recommend discovery, not the most expensive level |
| Low-powered audience or strict performance constraints | Prefer L1/L2; 3D only with fallback |
| No content owner or assets | Recommend content/asset phase first |
| Requests outside website specialization | Decline or refer out |

The tool must show **why** a level was suggested and must not imply a guaranteed price or
timeline. It must never hide cheaper levels.

## 10. Pricing methodology

Final prices are **not defined**. The approved method should combine:

1. **Scope-based effort estimate** — page count, unique layouts, components, 3D scenes,
   interactions, integrations, content work, QA matrix.
2. **Complexity multipliers** — custom art direction, shader work, accessibility requirements,
   device coverage, timeline compression, approval cycles.
3. **Risk reserve** — unknown content, third-party dependencies, legacy systems, unclear
   decision-making.
4. **Value consideration** — business impact, exclusivity and strategic importance, applied
   transparently and without exploiting urgency.
5. **Pass-through costs** — hosting, domains, fonts, stock, 3D assets, paid APIs, third-party
   licences, quoted separately with client approval.

### Commercial terms (proposed, requiring approval)

| Term | Proposal |
|---|---|
| Quote format | Fixed scope with assumptions, exclusions, revision rounds, validity period |
| Deposit | Percentage before work starts (value unresolved) |
| Milestones | Discovery/design, build, launch — invoiced against completed gates |
| Revisions | Defined rounds per stage; further work is a change order |
| Change control | Written scope change with price/time impact before work |
| Rush work | Explicit surcharge and capacity check; never a hidden premium |
| Ongoing care | Separate monthly/quarterly plan with defined response targets |
| Taxes | Applied according to the confirmed jurisdiction |
| Currency | Unresolved |
| Late payment | Policy unresolved; must comply with local law |

No agent may invent a price, discount, payment term or discount authority. Pricing proposals are
drafts until the owner approves them.

## 11. Add-ons (website lifecycle only)

Proposed, subject to approval and capability verification:

- website care plan (updates, backups, monitoring, small content changes);
- hosting/DNS/domain management;
- additional 3D scene or product explorer;
- additional language;
- content migration;
- technical SEO audit and remediation;
- accessibility remediation;
- performance tuning;
- analytics/consent configuration;
- copywriting or content structuring;
- photography/video coordination (third-party production, if offered);
- training/editor support.

Rejected add-ons: social media management, advertising campaigns, general branding, app
development, unrelated IT support. These would dilute the specialty.

## 12. Upgrade and change policy

- Moving up a level requires a new scope and quote; no automatic upgrade.
- Work already delivered may be credited only under an owner-approved policy (unresolved).
- Moving down after approval requires written agreement and may incur cancellation costs.
- Post-launch additions are change orders or a new phase, not free scope.

## 13. Assumptions and client responsibilities

- Client provides timely access to decision-makers.
- Client supplies or approves content, imagery and legal copy.
- Client ensures rights to supplied assets.
- Client provides access to required accounts (hosting, domain, analytics) through secure sharing.
- Client reviews at agreed gates within stated windows.
- Delays caused by missing content or approvals may move the timeline.
- Third-party service changes, outages or price changes are outside the studio's control.

## 14. Acceptance criteria per level

| Level | Minimum acceptance evidence |
|---|---|
| L1 | Sitemap, responsive pages, working form, a11y/performance report, deployment, handover |
| L2 | Approved creative direction, design system, pages, QA reports, training, handover |
| L3 | L2 evidence plus 3D scene, fallback, reduced-motion path, 3D performance report |
| L4 | L3 evidence plus multi-scene narrative, quality tiers, device QA, analytics events |
| L5 | L4 evidence plus navigable world, guided fallback, extensive device QA, maintenance plan |

## 15. Unresolved

| ID | Question | Blocks |
|---|---|---|
| S1 | Rate card, currency, tax jurisdiction, deposit % | Any public price or proposal |
| S2 | Page-count and revision-round entitlements per level | Proposal templating |
| S3 | CMS choice and licensing | L2–L5 proposals |
| S4 | Whether commerce/booking is offered at all | Scope boundary |
| S5 | Whether AR/VR is permanently out of scope | L4/L5 marketing claims |
| S6 | Maintenance plan contents and response targets | Care-plan sales |
| S7 | Photography/video/copy production partnerships | Add-on delivery |
| S8 | Upgrade credit policy | Sales conversations |
| S9 | Support-window duration per level | Contract terms |
| S10 | Third-party cost pass-through markup policy | Quotes and invoices |
