# Website Production Pipeline

| Field | Value |
|---|---|
| Document ID | ARCH-08 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Scope | Discovery through post-launch support |
| Core rule | A builder cannot verify its own final work; routine release needs an independent verifier |

---

## 1. Principles

1. **Every stage has an owner, an artefact and an exit gate.**
2. **No stage starts from verbal-only input.** Decisions are recorded.
3. **Independent verification.** QA and security are separate from build.
4. **Evidence, not assertions.** Screenshots, test results, Lighthouse JSON, verdicts.
5. **Change is explicit.** Scope, time and cost impact assessed before work.
6. **Accessibility and performance are stages, not afterthoughts.**
7. **The customer approves what they actually saw**, with the version identified.
8. **Launch is reversible.** Rollback plan and backups exist before deployment.
9. **Routine production is autonomous inside policy.** Design, build, test, repair and deploy run
   without per-stage owner approval; independent QA and security gates still apply.
10. **Restricted decisions stay human.** Payment authorization, contracts, legal/account ownership
    and high-risk exceptions are not delegated to agents.

## 2. Lifecycle

```
Discovery → Requirements → Research → Strategy → Information Architecture → Content
→ Creative Direction → UX → UI → Design System → Development → 3D/Motion → SEO
→ Testing → Independent QA → Correction → Customer Approval → Deployment (policy-checked)
→ Delivery → Support
```

Stages may overlap in execution, but a gate cannot be passed before its required evidence exists.

## 3. Stage specification

| # | Stage | Purpose | Accountable | Key artefacts | Exit gate |
|---|---|---|---|---|---|
| 1 | Discovery | Confirm fit, goals, constraints and decision process | A10/A01 | Discovery notes, fit decision, risk list | G0 Fit approved |
| 2 | Requirements | Capture scope, content, assets, accessibility and technical needs | A10 | Requirements version, uploads, clarification log, brief v1 | G1 Brief verified |
| 3 | Research | Understand audience, market, competitors and technical context | A02/A04/A05 | Research summary with sources and confidence | Research reviewed |
| 4 | Strategy | Define positioning, success measures, content and 3D rationale | A09 | Strategy note, success metrics, 3D go/no-go | G2 Strategy verified |
| 5 | Information Architecture | Structure content and journeys | A10 | Sitemap, flows, content model, a11y requirements | G2 IA verified |
| 6 | Content | Produce/validate copy, media, alt text, legal pages | A10 + Content owner | Content inventory, approved copy, asset list | Content ready or assumptions signed |
| 7 | Creative Direction | Set concept, visual territory and 3D art direction | A09 | Moodboard, art direction, scene concept | G3 Creative verified |
| 8 | UX | Design interaction and layout structure | A10 | Wireframes, prototypes, interaction specs, usability notes | G3 UX verified |
| 9 | UI | Design final screens and states | A11 | Responsive designs, states, motion specs | G4 UI verified |
| 10 | Design System | Codify tokens/components for reuse and consistency | A11 + A13 | Tokens, components, usage docs, a11y states | G4 System ready |
| 11 | Development | Build the site, CMS, integrations and tests | A13/A14 | Code, tests, build, implementation notes | G5 Build complete |
| 12 | 3D/Motion | Implement scenes, shaders, motion, fallback and tiers | A15 | Scene code, optimised assets, fallback, perf report | G5 3D ready |
| 13 | SEO | Technical SEO, metadata, structured data, redirects, analytics | A16 | SEO report, metadata, sitemap, redirects, events | G5 SEO ready |
| 14 | Testing | Functional, integration, a11y, performance, links, content | A17 + builders | Test report, defect list, evidence | G6 Testing complete |
| 15 | Independent QA | Independently verify acceptance criteria | A17 | QA verdict, severity list, evidence bundle | G6 QA pass/block |
| 16 | Correction | Fix defects and regressions | Builders | Fix commits, retest evidence | G6 Zero blockers |
| 17 | Customer Approval | Customer reviews the identified version | A10 + Client | Approval record, version/hash, change requests | G7 Written approval |
| 18 | Deployment | Release to production with monitoring and rollback | A14/A17 under policy | Deploy log, smoke test, backup, rollback plan | G8 Deploy verified |
| 19 | Delivery | Handover, training, access transfer, acceptance | A10 | Delivery pack, acceptance record, support start | G9 Delivery accepted |
| 20 | Support | Monitor, fix, maintain, gather feedback | A19/A20 | Tickets, incident log, feedback, care plan | Closure/renewal |

## 4. Gate criteria

### G0 — Fit approved

- Requested work fits the website specialization and one of the five levels.
- No prohibited service or unverifiable claim is required.
- Decision-maker and budget readiness are plausible.
- Lawful basis exists for processing and contact.
- If not, decline with a clear reason.

### G1 — Brief approved

- Goals, audience, scope, exclusions, assumptions and success measures documented.
- Content and asset status known, including what the client must supply.
- Accessibility, technical and legal constraints recorded.
- AI-generated analysis (if used) reviewed and corrected by an independent reviewer where it affects
  scope or price.
- Customer approves the brief version.

### G2 — Strategy and IA approved

- Positioning and success measures agreed.
- Sitemap, flows and content model approved.
- 3D decision justified (or explicitly deferred).
- Measurement plan defined without unverifiable targets.

### G3 — Creative and UX approved

- Concept and art direction approved against the brief.
- Wireframes/prototypes cover primary journeys and key states.
- Accessibility requirements embedded (focus, labels, motion, alternatives).
- 3D concept has a fallback and performance intent.

### G4 — UI and design system approved

- Responsive designs cover agreed breakpoints.
- Component states documented (hover, focus, disabled, error, loading, empty).
- Contrast and target sizes checked.
- Motion specs include reduced-motion behaviour.
- Design system tokens and component usage documented.

### G5 — Build complete

- All scoped pages/components implemented.
- Content and assets integrated; no placeholder copy.
- CMS/editor flows work (if scoped).
- Unit/integration tests pass.
- 3D scenes load, pause off-screen, expose controls and have a fallback.
- SEO essentials implemented.
- Known limitations documented.

### G6 — Independent QA passed

- Acceptance criteria verified with evidence.
- No open critical/high severity defects.
- Accessibility checks pass for critical journeys; known issues documented.
- Performance budgets met or waivers approved.
- Links, forms, emails (where testable), analytics and errors verified.
- Security review completed separately (A18).
- A17 did not build the work being reviewed.

### G7 — Customer approval

- Customer reviewed the exact version/hash in a preview.
- Approval or rejection recorded with reasons.
- Change requests assessed as included/change order.
- No approval is implied by silence; the policy is explicit.

### G8 — Deployment verified

- Backup taken and restore path known.
- Production environment/config checked.
- Deploy executed with a rollback plan.
- Smoke tests pass on production (desktop and mobile).
- DNS/TLS/redirects verified.
- Monitoring and alerts active.
- Post-deploy report recorded.

### G9 — Delivery accepted

- Delivery pack complete.
- Access/credentials transferred through a secure channel.
- Training completed or recorded.
- Support terms and start date confirmed.
- Final invoice status recorded.
- Customer acceptance documented.

## 5. RACI

Legend: **R** responsible, **A** accountable, **C** consulted, **I** informed.

| Stage | R | A | C | I |
|---|---|---|---|---|
| Discovery | A10/A06 | A10 | Client, A01 | Owner |
| Requirements | A10 | A10 | Client, A12 | A01 |
| Research | A02/A04/A05 | A05 | A09/A10 | Client |
| Strategy | A09 | A09 | A10, Client | A01 |
| IA | A10 | A10 | A09, A12, Client | A11 |
| Content | A10 + content owner | A10 | A16 | Client |
| Creative | A09 | A09 | A11, A15, Client | A10 |
| UX | A10 | A10 | A11, A12 | Client |
| UI | A11 | A11 | A09, A10 | Client |
| Design system | A11 | A11 | A13, A17 | — |
| Development | A13/A14 | A12 | A17, A18 | A01 |
| 3D/Motion | A15 | A15 | A09, A16, A17 | A12 |
| SEO | A16 | A16 | A13, Client | A12 |
| Testing | A17 + builders | A17 | A13/A14/A15/A16 | A12 |
| Independent QA | A17 | A17 | Builders | A01 |
| Correction | Builders | A12 | A17 | A01 |
| Customer approval | A10 | Client | A17 | A01 |
| Deployment | A14/A17 under policy | A17 | A18 | Client |
| Delivery | A10 | A10 | A17, Client | A01 |
| Support | A19/A20 | A19 | Builders | Client |

A17 is accountable for the QA verdict, not for the build. A18 is accountable for the security
verdict. For routine releases the independent verifier authorizes release on recorded evidence; the
owner is involved only for a policy-defined high-risk exception, legal/account action or
payment authorization.

## 6. Required inputs and client responsibilities

| Stage | Studio needs | Client must provide |
|---|---|---|
| Discovery | Access to decision-maker, context | Honest goals, constraints, budget readiness |
| Requirements | Content, assets, references | Timely answers, file rights |
| Research | Access to public sources | Introductions where needed |
| Strategy | Brand inputs | Approval of direction |
| IA | Content inventory | Content ownership and review |
| Content | Copy/asset plan | Approved copy and licensed assets |
| Creative/UX/UI | Feedback windows | Consolidated, authorised feedback |
| Build | Accounts/config access | Secure credential sharing |
| QA | Test data/accounts | Test scenarios if needed |
| Approval | Preview access | Written approval by authorised contact |
| Deployment | DNS/hosting access | Timely approvals |
| Delivery | Handover checklist | Acceptance and access confirmation |

## 7. Artefact templates (to be created in later phases)

- Discovery notes and fit score.
- Requirements form schema per level.
- Brief (versioned).
- Research summary with evidence.
- Strategy note.
- Sitemap and content model.
- Creative direction and moodboard.
- Wireframe/prototype package.
- UI and design-system spec.
- Technical architecture note.
- Test plan and QA report.
- Security review report.
- Customer approval record.
- Deployment and rollback record.
- Delivery pack and support plan.

Templates must be stored in the repository and versioned; they are not agent-invented per project.

## 8. Independent QA and security separation

| Role | Can build? | Can authorise routine release? | Can block? |
|---|---|---|---|
| Builder (A13/A14/A15) | Yes | No | Raise concerns |
| A17 QA Verifier | No | Yes, with recorded evidence; not alone on high-risk | Yes |
| A18 Security Reviewer | No | Security sign-off for high-risk; not alone on business release | Yes |
| Owner/guardian | May build in a solo setup | Only policy-defined high-risk exceptions/waivers, legal/account decisions and payment authorization | Yes |
| Client | No | Approves customer-facing acceptance | Can withhold approval |

If the owner is also the builder, independent QA/security agents plus a documented external review
(peer or specialist) provide the separation. The owner cannot mark QA as passed without recorded
evidence, and no agent may verify a fix it authored.

## 9. Change control

1. Change request recorded (who, what, why, when needed).
2. Impact assessed: scope, design, engineering, 3D, QA, timeline, cost, risk.
3. Classification: included in scope / change order / out of scope / reject.
4. Written approval by the authorised client contact and owner.
5. New version created; prior approval invalidated for affected artefacts.
6. Implementation and verification follow the normal gates.

Verbal changes are not implemented. Emergency fixes follow §11.

## 10. Release checklist

- [ ] Scope and acceptance criteria match the approved brief.
- [ ] No placeholder content, broken links or missing images.
- [ ] Forms validate, send and confirm; spam controls active.
- [ ] Analytics/consent configured and verified.
- [ ] Accessibility: keyboard, focus, contrast, labels, motion, alternatives.
- [ ] Performance budgets met or waiver approved.
- [ ] SEO: titles, descriptions, canonicals, sitemap, robots, structured data, redirects.
- [ ] Security: headers, TLS, auth, uploads, secrets, dependency check.
- [ ] 3D: fallback, controls, reduced motion, load failure handling.
- [ ] Backups and rollback plan verified.
- [ ] Monitoring/alerting active.
- [ ] Customer approval recorded.
- [ ] QA and security sign-offs recorded.
- [ ] Delivery pack ready.

## 11. Emergency fixes

Allowed only for active outages, security incidents or severe user-facing breakage.

1. Incident recorded with severity and impact.
2. Minimal fix implemented on a branch.
3. At least one independent verification (A17 or A18 as relevant).
4. Owner approves emergency deploy.
5. Post-incident review within a defined window; permanent fix and test added.
6. Retrospective approval/audit entry completed.

Emergency fixes may not be used to bypass normal scope or QA for convenience.

## 12. Definition of Ready / Done

**Ready:** brief approved, scope and exclusions clear, content/assets available or assumptions
signed, access available, success criteria and acceptance defined, risks known.

**Done:** acceptance criteria met, QA/security passed, deployed and smoke-tested, customer
approved, documentation and access handed over, support transition complete, remaining
limitations disclosed.

## 13. Delivery pack

- Source code repository access or archive.
- Licence inventory and attribution.
- Hosting/DNS/domain access transfer.
- CMS/editor guide and training recording.
- Design files and tokens (where contractually included).
- 3D assets, scene documentation and fallback notes.
- Performance/accessibility reports.
- Analytics and consent configuration.
- Backup/restore notes.
- Support terms and contact route.
- Known limitations and recommended next steps.

## 14. Support transition

- Support window and response targets confirmed (unresolved).
- Ticket route and escalation path explained.
- Monitoring and alert ownership defined.
- Care plan offered without pressure.
- Feedback request scheduled after a stable period.
- Post-launch review compares outcomes with the agreed success measures where measurable.

## 15. Metrics

| Metric | Purpose |
|---|---|
| Stage cycle time | Identify bottlenecks |
| Rework rate | Quality of inputs/decisions |
| QA defect escape rate | Effectiveness of gates |
| First-pass QA rate | Build quality |
| Change-order frequency | Scope clarity |
| Customer approval time | Decision friction |
| Deployment rollback rate | Release safety |
| Support ticket rate | Launch quality |
| Accessibility/performance regressions | Long-term quality |

## 16. Acceptance criteria

- [ ] All 20 stages have owners, artefacts and gates.
- [ ] No stage can be skipped without a recorded waiver.
- [ ] QA/security are independent of build.
- [ ] Customer approval identifies the exact version.
- [ ] Deployment has a rollback plan and smoke test.
- [ ] Delivery pack is complete and access is transferred securely.
- [ ] Support transition is documented.

## 17. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| P1 | Which gates require client sign-off vs internal | Owner | 2 |
| P2 | Revision rounds and approval windows | Owner | 3 |
| P3 | QA evidence format and storage | QA | 1 |
| P4 | Emergency deploy authority | Owner | 8 |
| P5 | Delivery pack contents per service level | Owner | 5 |
| P6 | Support window and response targets | Owner | 5 |
| P7 | External peer review arrangement for solo operation | Owner | 1 |
| P8 | Which analytics outcomes count as verified | Owner | 8 |
