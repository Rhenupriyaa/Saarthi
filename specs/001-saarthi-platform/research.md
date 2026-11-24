# Phase 0: Research & Decision Log

**Feature**: `001-saarthi-platform` | **Date**: 2026-11-24

### Decision 1: Client-Side State Management Pattern
- **Decision**: Use a single React Context backed by a `useReducer` and initialized from realistic mock data with `localStorage` snapshotting.
- **Rationale**: Saarthi is a frontend prototype. Introducing external stores like Redux, MobX, or Zustand violates Constitution Principle VI (Zero Unnecessary Packages) and Principle III (Minimal Code). A well-typed Context reducer provides predictable state transitions, clean separation, and immediate testability.
- **Alternatives Considered**: 
  - Zustand: Lightweight, but an unnecessary extra dependency when native React 19 handles local prototype state cleanly.
  - Scattered `useState` in page components: Leads to state divergence between the Overview Dashboard, Student Lists, and Teacher Attendance sheets.

### Decision 2: Styling and Theme Token Integration in Tailwind CSS v4
- **Decision**: Define semantic color variables (`--color-primary: #2A5A8A;`, `--color-accent: #F5A623;`, etc.) in `src/index.css` under `@theme`, then reference them as standard Tailwind classes (`bg-primary`, `text-accent`, etc.).
- **Rationale**: Tailwind CSS v4 uses native CSS `@theme` directives without requiring a `tailwind.config.js`. This preserves the existing `@import "tailwindcss";` setup and provides instant consistency across components while strictly adhering to the Saarthi Constitution and `frontend-design` token specification.
- **Alternatives Considered**:
  - Hardcoded hex classes (`bg-[#2A5A8A]`): Fragile, repetitive, and prone to copy-paste typos.

### Decision 3: Multi-Cycle Chronological History Modeling
- **Decision**: Model student welfare history as an append-only array of discriminated union events (`AttendanceEvent | DropoutEvent | FollowUpEvent | ReEnrolmentEvent`) on the student record, sorted chronologically.
- **Rationale**: Students can drop out and re-enrol multiple times. Replacing previous dropout records or overwriting statuses destroys historical context. An append-only timeline guarantees that every dropout reason, follow-up attempt, and re-entry is preserved and verifiable (FR-052, FR-053).
- **Alternatives Considered**:
  - Separate top-level tables with foreign keys: Feasible, but adds unnecessary pointer lookups for a client-side prototype. Nested event objects simplify timeline rendering.

### Decision 4: Absence Calculation Strategy
- **Decision**: Encapsulate rolling 30-day and consecutive absence detection in a pure TypeScript function `calculateStudentAbsenceAlert()` utilizing `date-fns/subDays` and `date-fns/isWithinInterval`.
- **Rationale**: Calculating alerts in a dedicated pure helper keeps the UI components lean and allows automated verification of edge cases (e.g., student missing exactly 3 consecutive days vs. 5 non-consecutive days over 35 days).
