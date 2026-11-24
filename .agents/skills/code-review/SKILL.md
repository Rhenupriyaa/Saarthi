---
name: code-review
description: Reviews this React and TypeScript project for functional correctness, bugs, accessibility, responsive behaviour, maintainability, security and consistency with the project specification.
license: Complete terms in LICENSE.txt
---

# Code Review Skill

This skill equips the agent to perform a comprehensive review of the Sarathi React + TypeScript codebase.  It defines a **repeatable, safety‑first workflow** that must be followed before any code changes are made.

## Review Procedure

1. **Read the project specification** – locate and read the current `spec.md` (or equivalent) to understand functional goals, user flows, and data handling requirements.
2. **Validate UI interactions** – manually verify that all buttons, forms, navigation links, and interactive elements work as described.  Look for broken `onClick`, missing `href`, or disabled controls.
3. **Inspect React state management & TypeScript** – run the TypeScript compiler (`tsc --noEmit`) and scan for:
   - Unhandled promise rejections
   - Incorrect prop types
   - Redundant state or anti‑pattern usages (e.g., excessive lifting, mutable state).
4. **Responsive layout check** – view the app in three breakpoints (desktop ≥ 1200 px, tablet ≈ 768‑1199 px, mobile < 768 px) and confirm that layout, typography, and navigation adapt without overflow or overlapping elements.
5. **Keyboard accessibility & contrast** – ensure every interactive element is reachable via `Tab`, has a visible focus ring, proper `aria-label`s, and that text/background colour combinations meet WCAG AA (≥ 4.5:1).  Verify that form fields have associated `<label>` elements.
6. **Detect duplicated or overly complex components** – search for near‑identical component implementations, large monolithic files, or deeply nested conditional rendering that could be refactored.
7. **Data privacy audit** – scan the repository for any real student or teacher personal data, credentials, API keys, or secrets.  Any such occurrence must be flagged as **Critical**.
8. **Mock data verification** – confirm that all sample data files (e.g., `mockStudents.json`) are clearly fictional and contain no identifiable real‑world information.
9. **Report findings** – produce a structured report grouped by severity:
   - **Critical** – security, privacy, or functionality that completely blocks the app.
   - **High** – major bugs or accessibility violations that severely impact users.
   - **Medium** – functional issues, performance concerns, or maintainability problems.
   - **Low** – style inconsistencies, minor refactoring suggestions.
10. **Explain intended fixes** – before modifying any file, write a brief description of the change, why it is needed, and the expected impact.
11. **Run build & lint** – after applying fixes, execute the project’s build (`npm run build` or equivalent) and lint (`npm run lint`).  Capture and report any errors.
12. **Test confirmation** – only mark a test or lint step as *passed* after the command finishes successfully and the output shows no failures.

## Usage Guidelines
- **Never modify code** until the above explanation step has been communicated and approved.
- Keep the review report concise but exhaustive; include file paths and line numbers for each issue.
- When fixing, prefer the least invasive change (e.g., updating a prop type rather than rewriting a component).
- Document any assumptions made during the review in the report’s “Notes” section.

---

*End of skill definition.*