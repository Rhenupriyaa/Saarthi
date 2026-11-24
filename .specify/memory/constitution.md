<!--
Sync Impact Report:
- Version change: Unratified Draft -> 1.0.0
- Ratified: 2026-11-24 | Last Amended: 2026-11-24
- Core Principles Defined:
  1. User-First Development for Teachers and Educational Volunteers
  2. Distinctive, Consistent, and Accessible UI Design
  3. Minimal, Maintainable, and Efficient Code
  4. Strict TypeScript and Sensible React Architecture
  5. Reuse of Existing Dependencies and UI Components
  6. Zero Unnecessary Packages, Abstractions, or Duplication
  7. Responsive Design and Deep Accessibility (WCAG AA)
  8. Student Data Privacy and Fictional Mock Data Integrity
  9. Code Review, Continuous Validation, and Quality Gates
  10. Spec Kit Workflow for Every Major Feature
- Added Sections:
  - Technical Constraints & Stack Standards
  - Development Workflow & Quality Gates
- Governance: Formalized amendment procedure, versioning rules, and compliance requirements.
- Deferred Items / TODOs: None.
-->

# Saarthi Constitution

## Core Principles

### I. User-First Development for Teachers and Educational Volunteers
Saarthi is designed specifically for teachers, school educators, and NGO educational volunteers—not corporate administrators or software developers. Every screen, form, workflow, and data presentation MUST prioritize clarity, empathy, and immediate ease of use. Workflows MUST minimize cognitive overhead and administrative fatigue, allowing users to rapidly identify at-risk students, record interactions, track interventions, and organize support activities with minimal friction. Jargon, cryptic system status messages, and confusing configurations are strictly prohibited.

### II. Distinctive, Consistent, and Accessible UI Design
The visual interface MUST adhere strictly to the approved Saarthi design system and the `frontend-design` skill authority. The interface MUST establish an approachable, trustworthy, and dignified visual identity that rejects generic, AI-generated dashboard tropes (such as homogeneous card grids, gratuitous gradients, repetitive floating icons, or ungrounded decorative widgets).
- **Primary Color**: Deep Slate-Blue (`#2A5A8A`) for structure, trusted brand presence, and primary hierarchy.
- **Secondary Accent**: Warm Amber (`#F5A623`) for intentional calls to action and focal highlights without visual alarm.
- **Light Canvas**: Soft Off-White (`#F9FAFC`) providing low eye-strain for extended classroom and field sessions.
- **Dark Text**: Muted Charcoal (`#3E4A5B`) ensuring high readability and WCAG AA compliance.
- **Semantic Accents**: Error/Drop-out Risk (`#D9534F`), Success/Retained (`#5CB85C`), Information/Pending (`#5BC0DE`).
- **Typography**: Inter typeface with deliberate hierarchy, proportional line spacing, and line lengths under 75 characters.

### III. Minimal, Maintainable, and Efficient Code
Code MUST be clean, concise, readable, and directly purposeful. Overengineering, speculative abstractions ("just in case" helpers), and needless boilerplate are prohibited. Developers MUST prefer the simplest implementation that completely satisfies the requirements. Every component, function, and state variable MUST have a single, obvious responsibility. Components used only once MUST NOT be extracted into separate files unless required for clarity or modular testing.

### IV. Strict TypeScript and Sensible React Architecture
All code MUST pass TypeScript compilation in strict mode with zero errors. The `any` type is strictly forbidden as a shortcut; explicit types and discriminating unions MUST be used to represent student statuses, risk levels, and activity lifecycles. React state MUST remain localized and close to where it is consumed. State management MUST avoid anti-patterns like duplicate state, unnecessary effects (`useEffect` for derived values), or excessive prop drilling.

### V. Reuse of Existing Dependencies and UI Components
Development MUST leverage the established technology foundation: React 19, TypeScript, Vite, Tailwind CSS v4, Base UI (`@base-ui/react`), Class Variance Authority (`cva`), `cn`, Lucide icons (`lucide-react`), Recharts, and Date-fns. When building UI components, teams MUST extend and compose existing Base UI/shadcn-style primitives (such as `Button` in `src/components/ui/button.tsx`) rather than creating ad-hoc, divergent element implementations.

### VI. Zero Unnecessary Packages, Abstractions, or Duplication
No new third-party dependencies may be installed without explicit evaluation and compelling justification. Existing utilities and standard web APIs MUST be utilized first. Duplicated code paths and copy-pasted UI blocks MUST be refactored into clean, cohesive components when repeated across workflows, but duplication MUST NOT be combated with premature, overly generic abstractions.

### VII. Responsive Design and Deep Accessibility (WCAG AA)
The application MUST be fully functional and visually balanced across all viewports: desktop (≥1200px), tablet (768px–1199px), and mobile (<768px). Touch targets MUST be appropriately sized (minimum 44x44px where interactive). Full keyboard accessibility is non-negotiable: logical tab order, visible focus rings (`focus-visible`), explicit `aria-label`s on icon buttons, proper label associations on form inputs, and adherence to `prefers-reduced-motion`. Color MUST NEVER be the sole indicator of critical student risk status.

### VIII. Student Data Privacy and Fictional Mock Data Integrity
Student welfare and privacy are paramount. The codebase, repositories, commit history, and test fixtures MUST NEVER contain real personal identifying information (PII), real school records, credentials, or production secrets. All demonstration, development, and test data MUST be explicitly, recognizably fictional while preserving authentic educational context and realistic operational patterns.

### IX. Code Review, Continuous Validation, and Quality Gates
Every code modification MUST undergo review according to the project's `code-review` skill. Prior to committing or approving changes, the team MUST run:
1. Static analysis and linting (`npm run lint` / oxlint).
2. Type checking and production bundle verification (`npm run build` / `tsc -b && vite build`).
No test, build, or lint check may be reported as passing unless it has actually been executed and verified.

### X. Spec Kit Workflow for Every Major Feature
All major features, structural additions, and complex user flows MUST strictly follow the Spec Kit lifecycle:
1. **Specify** (`/speckit-specify`): Define user stories, requirements, and edge cases.
2. **Clarify** (`/speckit-clarify`): Resolve underspecified questions before designing.
3. **Plan** (`/speckit-plan`): Map technical architectures, file impacts, and design tokens.
4. **Tasks** (`/speckit-tasks`): Generate actionable, dependency-ordered task checklists.
5. **Analyze & Implement** (`/speckit-analyze` & `/speckit-implement`): Execute systematically with verification at each step.
No direct feature code may bypass this specification-led process.

## Technical Constraints & Stack Standards

- **Core Stack**: React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite` with `@import "tailwindcss";`), Base UI primitives.
- **Path Resolution**: Path alias `@/` mapped to `./src/*` across both Vite and TypeScript configurations (`tsconfig.app.json`).
- **Styling Architecture**: Native Tailwind CSS v4 utility classes paired with semantic CSS variables for design tokens. No legacy Sass or inline style overrides.
- **Iconography**: `lucide-react` used consistently for navigational and instructional icons; icons MUST include accessible textual alternatives or `aria-hidden="true"`.

## Development Workflow & Quality Gates

1. **Pre-Implementation**: Review relevant specification (`spec.md`) and verify alignment with the 10 Core Principles.
2. **Implementation**: Build incrementally, reusing existing components and maintaining strict typing.
3. **Self-Review**: Run the `code-review` skill checks for accessibility, responsiveness, edge-case handling, and lack of real PII.
4. **Verification**: Execute `npm run build` to confirm zero TypeScript compilation errors and bundle stability.

## Governance

This constitution serves as the foundational agreement for all development on Saarthi. Its principles supersede ad-hoc preferences and shortcut implementations.
- **Amendments**: Any change to these principles requires documentation of the rationale, version incrementation, and explicit human stakeholder approval.
- **Versioning Policy**:
  - **MAJOR**: Incompatible principle removals or foundational architecture pivots.
  - **MINOR**: Addition of new principles, governance policies, or material expansions.
  - **PATCH**: Clarifications, wording corrections, or non-semantic updates.
- **Compliance**: All feature pull requests, code reviews, and automated workflows MUST audit against this document.

**Version**: 1.0.0 | **Ratified**: 2026-11-24 | **Last Amended**: 2026-11-24
