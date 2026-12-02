# Customer Experience

| Field | Value |
|---|---|
| Document ID | ARCH-03 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Scope | Public site, 3D entry, service exploration, intake, portal, support, feedback |
| Baseline | Mobile-first, WCAG 2.2 AA, reduced-motion support, non-WebGL fallback |

---

## 1. Experience principles

1. **Clarity before spectacle.** A visitor must understand the offer, the five levels and the next
   step before encountering a heavy experience.
2. **The 3D layer is optional and respectful.** It never blocks content, navigation or contact.
3. **Progressive disclosure.** Complex requirements are asked in stages, with only relevant
   questions visible.
4. **No dead ends.** Every state offers a next action: continue, save, ask, retry or contact.
5. **Honest automation.** AI assistance is disclosed, editable and human-reviewed before it
   affects a commercial commitment.
6. **Visible progress.** The portal shows where a project is, what is waiting on whom, and what
   happens next.
7. **Accessible by construction.** Keyboard, screen reader, reduced motion, contrast and zoom are
   designed in, not patched later.
8. **Privacy by default.** Collect the minimum; explain why; make deletion requestable.

## 2. Audiences and jobs

| Visitor state | Job to be done | Success signal |
|---|---|---|
| Exploring | Understand whether this studio can deliver the right kind of website | Reaches work/services and can articulate the difference |
| Comparing | Decide between levels and providers | Uses comparison without confusion; sees honest fit guidance |
| Ready to start | Submit requirements without friction | Completes intake with files and receives confirmation |
| Evaluating 3D | Judge 3D craft without a slow/broken experience | Sees the scene or a high-quality fallback; can skip |
| Existing customer | Know project status and act on approvals | Finds status, files and pending actions quickly |
| Support seeker | Resolve an issue or create a ticket | Gets an answer or a tracked ticket |
| Returning prospect | Resume a saved submission | Draft restored with no data loss |

## 3. Journey map

```
Awareness ──► Evaluation ──► Trust ──► Initiation ──► Clarification ──► Proposal
    │             │            │           │              │               │
 Homepage      Work/Case    Process/     Requirements   AI-assisted     Scope review
 + 3D entry    studies      Security/    form + uploads clarification    + approval
               Services     Accessibility + recommendation
    │
    └──► Delivery ◄── Onboarding ◄── Contract ◄── Acceptance
             │
             ├── Portal: status, files, messages
             ├── Revisions + approvals
             ├── Support: chatbot → ticket → verified resolution
             └── Feedback → testimonial request (consent)
```

## 4. Sitemap

```
/                               Homepage
/work                           Portfolio index (client + demonstration)
/work/[slug]                    Case study / demonstration
/services                       Five-level overview
/services/essential-website     L1
/services/signature-website     L2
/services/3d-experience-core    L3
/services/3d-experience-advanced L4
/services/immersive-full-3d     L5
/compare                        Comparison + recommendation
/process                        Production process and gates
/about                          Studio, principles, real credentials only
/start                          Project initiation
/start/[draftId]                Saved draft (authenticated or tokenised)
/portal                         Customer dashboard (auth)
/portal/projects/[id]           Project overview
/portal/projects/[id]/files     Files
/portal/projects/[id]/messages  Messages
/portal/projects/[id]/revisions Revisions and approvals
/portal/projects/[id]/support   Support tickets
/support                        Help centre / chatbot / ticket entry
/legal/privacy                  Privacy notice
/legal/terms                    Terms
/accessibility                  Accessibility statement
/security                       Security and data handling
/status                         Service status (when monitoring exists)
```

## 5. Page specifications

| Page | Primary intent | Required content | Key actions | States |
|---|---|---|---|---|
| Homepage | Communicate specialty and quality | Positioning, proof/portfolio, five levels, process, CTA | Explore work, compare, start | Default, reduced motion, no-WebGL, slow network |
| Work index | Prove capability | Filters, labelled projects, thumbnails, outcome/approach summary | Open case study | Empty (until demos exist), filtered-empty |
| Case study | Build trust through specifics | Context, problem, constraints, approach, craft, outcome evidence, limitations | Start similar project, next case | Metric missing, permission-limited |
| Services overview | Explain the ladder | Five levels, differences, fit, CTA | View level, compare | — |
| Service detail | Qualify and educate | Scope, suitability, deliverables, exclusions, process, pricing policy, FAQ | Start at this level, ask a question | Pricing pending |
| Compare | Reduce decision friction | Side-by-side matrix, recommendation, honest trade-offs | Recommend, start | No answers yet, low confidence |
| Process | Reduce perceived risk | Stages, client inputs, gates, QA, approvals | Start, ask | — |
| About | Human trust | Real story, principles, capabilities, no invented team | Contact, start | — |
| Start | Capture requirements | Wizard, conditional questions, uploads, consent, save | Save, submit | Validation error, upload error, session expired |
| Support | Resolve issues | Knowledge search, chatbot, ticket form, status | Ask, create ticket | Unknown answer, outage |
| Portal | Manage engagement | Status, next action, files, messages, approvals, invoices | Upload, approve, message | Empty, loading, permission denied |

## 6. Homepage specification

Recommended section order:

1. **Hero** — one sentence stating the specialty + primary CTA ("Start a project") and secondary
   ("View work"). Optional 3D entry as an enhancement, not a gate.
2. **Proof strip** — labelled demonstration/client work, not fake logo walls.
3. **Five levels** — concise cards with fit and differentiators.
4. **Selected work** — two to four pieces with level labels.
5. **Approach** — three to five principles tied to delivery.
6. **Process preview** — stages and independent QA.
7. **Trust** — accessibility, performance, security, honest limitations.
8. **FAQ** — pricing policy, timelines, 3D support, ownership.
9. **Final CTA** — start or ask a question.

Content requirements: no autoplay audio, no fake counters, no unverified claims, no stock
testimonials, no "award-winning" without evidence.

## 7. 3D entry experience

### 7.1 Entry contract

The 3D entry is a **skippable enhancement**. The static hero must contain the full proposition,
navigation and CTA before the 3D scene becomes interactive.

| Stage | Behaviour |
|---|---|
| Detect | Check WebGL support, device memory hints where available, `prefers-reduced-motion`, connection hints |
| Offer | Show a lightweight poster with "Enter 3D experience" and "Continue without 3D" |
| Load | Lazy-load the 3D chunk after intent or idle; show real progress; allow cancel |
| Play | Scene runs with capped DPR, paused when off-screen/hidden, and a visible exit |
| Fallback | Static image/video or 2D narrative with equivalent information and CTA |

### 7.2 Interaction and accessibility

- Keyboard: Tab to enter, arrow/WASD where meaningful, Escape to exit, visible focus.
- Touch: tap/drag alternatives; no gesture-only requirement; no pinch-only zoom.
- Screen reader: the scene has a text summary and a link to the equivalent content; decorative
  canvas is hidden from the accessibility tree.
- Reduced motion: no camera drift, parallax or scroll-jacking; a static or gently cross-faded
  version is used.
- Motion sickness: no forced dolly/zoom loops; user-controlled movement only.
- Sound: off by default; visible mute control; no audio required for meaning.
- Pause: animation pauses when the tab is hidden and when the user requests it.

### 7.3 Performance contract

- 3D code is split from the initial bundle.
- Poster/first content renders before the scene.
- Texture/geometry compression is required for production (tooling missing today).
- DPR capped (proposed max 2, lower on low-power signals).
- Scene pauses when off-screen.
- A "low power" mode removes post-processing and reduces asset quality.
- If loading exceeds a configured threshold or fails, the fallback is shown automatically with a
  retry option.

### 7.4 Non-WebGL fallback

The fallback is a designed experience, not an error page:

- same headline, value proposition and CTA;
- high-quality still or short muted video with captions;
- 2D sequence explaining what the 3D scene shows;
- explicit note: "Your device is using the standard experience."

## 8. Five-level service exploration

- A persistent level switcher (tabs or segmented control) with accessible names.
- Each level shows: purpose, fit, baseline scope, exclusions, complexity, deliverables, pricing
  policy, CTA.
- On mobile, levels become a vertical stack or accordion — not a horizontal scroll trap.
- Deep links work (`/services/3d-experience-core`).
- Comparison selection is preserved when moving between levels.
- No level is visually hidden or de-emphasised to push a higher price.

## 9. Comparison and recommendation

### 9.1 Comparison

Rows: best for, page range, custom design, motion, 3D scenes, fallback, CMS, integrations,
technical SEO, device QA, handover, relative effort. Include "not sure?" guidance.

### 9.2 Recommendation flow

1. Ask five to seven fit questions (goal, content readiness, 3D intent, audience/device
   constraints, timeline, budget readiness).
2. Show a recommended level with reasons and caveats.
3. Always show the adjacent cheaper option and what it gives up.
4. If confidence is low, recommend a discovery conversation instead of a package.
5. Never present a price or delivery date as guaranteed.

Rules live in `SERVICE_CATALOG.md` §9 and must be implemented server-side so copy cannot drift.

## 10. Project initiation wizard

| Step | Content | Validation | Save |
|---|---|---|---|
| 1. Contact | Name, email, company, role, preferred contact | Email format, consent to contact | Local + server draft |
| 2. Project | Service level, goals, audience, current site, timeline | Required fields by level | Auto-save |
| 3. Requirements | Conditional question set | Server schema validation | Auto-save |
| 4. Content/assets | Upload logo, images, video, documents, references | Type/size/count; quarantine | Per-file status |
| 5. Constraints | Budget readiness, decision process, must-haves, exclusions, accessibility needs | No hidden required budget | Auto-save |
| 6. Review | Summary, edit links, AI analysis (if enabled), consent | Consent required | Immutable submission version |
| 7. Submit | Confirmation, reference number, next step | Idempotent submit | Receipt |

Rules:

- Allow "not sure yet" where it does not block qualification.
- Do not require an account to begin; require email verification to access a saved draft across
  devices, or use a single-use resume token.
- Never lose answers on validation failure.
- Show progress and estimated time honestly; do not invent a precise minute count.
- Stop duplicate submissions via idempotency keys and rate limits.
- If the user selects L5, do not hide the fact that a discovery call is required.

## 11. Dynamic requirements engine

### 11.1 Model

Forms are data, not hard-coded pages:

```json
{
  "form_id": "req_v1",
  "service_level": "L3",
  "version": 1,
  "sections": [
    {
      "id": "goals",
      "title": "Project goals",
      "fields": [
        {
          "id": "primary_goal",
          "type": "single_select",
          "label": "What should the site achieve first?",
          "required": true,
          "options": ["Generate enquiries", "Showcase work", "Launch a product", "Other"]
        },
        {
          "id": "other_goal",
          "type": "text",
          "label": "Describe the goal",
          "visible_when": { "field": "primary_goal", "equals": "Other" }
        }
      ]
    }
  ]
}
```

Supported field types: short text, long text, email, phone, URL, single select, multi select,
boolean, number, date, file, repeatable group, consent. No free-form HTML from clients.

### 11.2 Conditional logic

- Conditions: `equals`, `not_equals`, `in`, `not_in`, `is_answered`, `is_empty`, combined with
  `all`/`any`.
- Conditions are evaluated client-side for UX and **server-side for validation and storage**.
- Hidden fields are not required; stale hidden answers are excluded from the submitted snapshot
  unless explicitly retained.
- Legal consent fields cannot be conditionally hidden.
- Logic is versioned with the form; submissions store `form_version` and a rendered snapshot.

### 11.3 Starter question groups (proposed)

**All levels:** business description, ideal customer, primary goal, current site/URL, what works
and what does not, content readiness, brand assets, decision-makers, timeline, budget readiness,
success measures, accessibility/legal constraints.

**L1:** page list, contact/enquiry routing, domain/hosting ownership, logo/photos, analytics needs.

**L2:** brand guidelines, art-direction references, page count, CMS/editor needs, integrations,
motion preference, copy support, photography plans.

**L3:** 3D subject, existing 3D assets, interaction goal, fallback preference, target devices,
performance constraints, sound preference.

**L4:** scene count, narrative arc, product/story data, animation assets, audio, device matrix,
analytics goals, maintenance capacity.

**L5:** spatial concept, world navigation, content per zone, asset production capacity, fallback
expectations, long-term maintenance commitment, device/accessibility constraints.

This is a starter schema. Final questions require owner and creative review.

## 12. Upload experience

| Aspect | Baseline |
|---|---|
| Accepted types | images (JPEG/PNG/WebP/AVIF), video (MP4/WebM), documents (PDF/DOCX/XLSX/PPTX/TXT/MD) |
| Rejected | executables, scripts, HTML, SVG (initially), archives, password-protected files, unknown types |
| Per-file limit | Proposed: images 15 MB, video 200 MB, documents 25 MB (configurable) |
| Per-submission | Proposed: 20 files / 500 MB total (configurable) |
| Progress | Per-file progress, retry, remove, replace |
| Errors | Specific reason, no silent failure |
| Security | Server-side type sniffing, random stored names, quarantine, manual review until malware scanning exists |
| Privacy | Notice explaining storage, access and retention; no public URLs |

Large video: if resumable/chunked upload is not implemented, state the limit clearly rather than
failing late. Production should use direct-to-object-storage signed uploads.

## 13. AI-assisted requirements analysis and clarification

### 13.1 Analysis output (draft, internal/customer-visible as appropriate)

- summary of the request in plain language;
- stated goals and success measures;
- perceived gaps and contradictions;
- content/asset readiness;
- suggested service level with reasoning;
- risk/effort drivers;
- clarification questions (maximum of five initially).

### 13.2 Rules

- Disclose: "AI-assisted summary; reviewed by a human before it affects scope or price."
- Never generate a binding quote, deadline or promise.
- Show confidence per item; low-confidence items become questions, not assertions.
- The customer can edit their answers; edits create a new submission version.
- A human must approve the brief before proposal work starts.
- Clarification conversation is scoped to requirements. Legal, payment or complaint topics route
  to a human.

### 13.3 Brief

The brief contains: client context, objectives, audience, scope by level, deliverables,
exclusions, assumptions, content/assets status, technical constraints, accessibility/legal
requirements, timeline drivers, open questions and approvals. It is versioned and immutable once
approved.

## 14. Proposal and scope review

- Proposal shows scope, exclusions, assumptions, revision rounds, price, validity, payment
  schedule and next step.
- Prices come only from the approved rate card and an owner-approved draft.
- The customer can accept or request changes; acceptance creates a record, not a contract unless
  the contract step is completed.
- No dark patterns: no pre-selected add-ons, no false deadlines, no hidden fees.
- If e-signature is unavailable, the process must say how acceptance is recorded and verified.

## 15. Customer account and portal

### 15.1 Authentication

- Email + password or email magic link (provider unresolved).
- Email verification; secure password reset; session expiry; logout everywhere.
- Optional MFA for staff, not necessarily customers at launch (decision unresolved).
- Account deletion request path; data export on request.

### 15.2 Portal modules

| Module | Contents | Permissions |
|---|---|---|
| Dashboard | Active project, next action, pending approvals, unread messages | Own projects only |
| Project overview | Level, stage, milestones, owner, dates (if committed), status history | Own project |
| Files | Shared files, versions, upload, download | Own project; staff scoped |
| Messages | Threaded project communication, attachments | Own project |
| Revisions | Request, view status, approve/reject with reason | Own project |
| Approvals | Design/scope/deploy approvals with version context | Authorised contact |
| Invoices | Status only (paid/unpaid/overdue), download when available | Billing contact |
| Support | Tickets, status, replies, resolution confirmation | Own project |
| Feedback | Delivery survey, issue report, testimonial consent | Own project |

### 15.3 Progress model

Stages: Discovery → Requirements → Research → Strategy → IA → Content → Creative direction → UX →
UI → Design system → Development → 3D/Motion → SEO → Testing → Independent QA → Correction →
Customer approval → Deployment → Delivery → Support.

The customer sees a simplified stage label, the current gate, what is waiting on them, and the
last update time. Internal detail is not exposed.

## 16. Revisions and approvals

- A revision request captures: what to change, why, reference/version, priority, requested date.
- The studio classifies it as included, change order or out of scope, with a reason.
- Approval screens show the exact version being approved (image diff, document version or
  deployment preview).
- Approvals record: actor, timestamp, version/hash, decision, comment, IP/user agent where lawful.
- Rejections require a reason and create an actionable task.
- Approved artefacts are immutable; later changes create a new version.
- A customer cannot approve on behalf of another contact unless authorised.

## 17. Support and issue tracking

- Entry points: `/support`, portal, chatbot, email (when configured).
- Knowledge assistant answers only from the approved knowledge base, with citations.
- Unknown answers are acknowledged and escalated; no invention.
- Ticket fields: project (optional), category, description, severity, attachments, contact.
- Statuses: New → Triaged → In progress → Waiting on customer → Resolved → Closed → Reopened.
- "Resolved" requires customer confirmation or an explicit closure policy (unresolved).
- Every ticket has a timeline; internal notes are never shown to the customer.
- Security or data-loss reports bypass normal queue and escalate immediately.

## 18. Feedback

- Post-delivery survey: overall satisfaction, clarity, communication, quality, likelihood to
  recommend (only if legally and methodologically appropriate), open comment.
- Optional issue report linked to support.
- Testimonial publication requires explicit consent and accurate attribution.
- Negative feedback creates a follow-up task; it is not hidden or deleted.

## 19. Notifications

| Event | Channel | Rule |
|---|---|---|
| Submission received | Email + on-screen | Immediate, idempotent |
| Clarification needed | Email + portal | Batched if multiple |
| Proposal ready | Email + portal | Approval-gated send |
| Approval requested | Email + portal | Reminder after configured interval |
| Message received | Email digest/instant (preference) | No PII in subject lines |
| Ticket updated | Email + portal | Status changes only |
| Invoice status | Email + portal | No card data in email |
| Security incident | Direct human contact | Legal/privacy review |

Provider, templates and deliverability setup are unresolved.

## 20. States and content design

Every screen defines: default, loading, empty, partial, error, offline, permission-denied,
no-JavaScript (public content), no-WebGL, reduced-motion and low-power.

Content rules:

- Plain language; define technical terms.
- Errors say what happened, what to do and whether data was saved.
- Never blame the user.
- No fake progress or invented wait times.
- Microcopy states how AI is used, that routine agent work is independently verified where it
  affects the customer, and how to reach a human.
- Dates are explicit and timezone-labelled when a commitment exists; otherwise use relative
  status ("awaiting review") rather than a fabricated date.

## 21. Accessibility requirements (WCAG 2.2 AA baseline)

- Semantic landmarks, heading order and skip links.
- Full keyboard operation, logical focus order, visible focus, no keyboard traps.
- Focus not obscured by sticky headers or overlays.
- Target size ≥ 24×24 CSS px (larger for primary actions recommended).
- Dragging has a single-pointer alternative.
- Contrast ≥ 4.5:1 for normal text, 3:1 for large text and UI components.
- Form labels, instructions, error identification and suggestions; error summary with links.
- Status messages announced without moving focus.
- Accessible authentication: no puzzle/cognitive test; paste allowed; password managers work.
- Redundant entry avoided; previously entered data can be reused.
- Consistent help location across pages.
- Reduced motion honoured; no essential information conveyed only by motion.
- Captions/transcripts for video; audio descriptions where needed.
- 3D has a text alternative and an equivalent non-3D path.
- Zoom to 200% and reflow at 320 CSS px without loss of content.
- Screen-reader testing with at least one desktop/mobile reader before launch (tools external).

## 22. Performance budgets

| Surface | Budget (proposed) |
|---|---|
| Marketing LCP | ≤ 2.5 s p75 mobile |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Initial JS | ≤ 250 KB gzip excluding lazy 3D |
| Fonts | ≤ 2 families, subset, `font-display: swap` |
| Images | AVIF/WebP, responsive `srcset`, lazy below fold |
| 3D | Lazy chunk, compressed assets, DPR cap, paused off-screen |
| Portal | Interactive within 3 s on reference mid-tier device |

Budgets become release gates; waivers follow the documented policy and high-risk waivers require
owner acceptance.

## 23. Privacy, analytics and consent

- Analytics provider unresolved; prefer privacy-friendly, cookieless where lawful.
- Consent required for non-essential tracking; reject is as easy as accept.
- No PII in analytics event names or URLs.
- Form data is used only for the stated purpose.
- Uploaded files are private by default.
- Chat transcripts are retained per policy and available for deletion request.
- Data-subject request path documented before launch.

## 24. Acceptance criteria

- [ ] All five levels are reachable, comparable and correctly named.
- [ ] 3D entry is skippable and has a designed fallback.
- [ ] Core content and contact path work without JavaScript/WebGL.
- [ ] Requirements forms support conditional logic for all five levels.
- [ ] Uploads enforce type, size, count and quarantine rules.
- [ ] AI output is disclosed, editable and never commercially binding.
- [ ] Portal shows only the authenticated customer's data.
- [ ] Revision and approval records are immutable and attributable.
- [ ] Support unknown answers escalate; tickets cannot be falsely "resolved".
- [ ] WCAG 2.2 AA checks pass for critical journeys.
- [ ] Performance budgets pass or have approved waivers.
- [ ] Every page has empty/loading/error/offline states designed.

## 25. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| C1 | Account required before or after submission? | Owner | 4 |
| C2 | Email verification/magic-link vs password | Architecture | 4 |
| C3 | Exact upload limits and accepted formats | Owner + Security | 4 |
| C4 | AI disclosure wording and visibility | Owner + legal | 7 |
| C5 | Which portal stages are customer-visible | Owner | 5 |
| C6 | Support hours, response targets, closure policy | Owner | 5 |
| C7 | Survey method and testimonial consent flow | Owner | 5 |
| C8 | Analytics/consent provider | Owner | 2 |
| C9 | Multi-language support | Owner | 2 |
| C10 | Accessibility conformance statement wording | Owner + legal | 2 |
