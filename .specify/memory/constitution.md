<!--
Sync Impact Report

- Version change: 1.0.0 -> 1.0.1
- Modified principles:
  - V. Accessible Interface and Meaningful Confidence:
    referenced the authoritative frontend engineering conventions.
- Added sections: none.
- Removed sections: none.
- Added references:
  - docs/engineering/frontend-conventions.md
- Follow-up TODOs: none.
-->

# PiraFood Constitution

## Core Principles

### I. Simple Product, Sophisticated Engineering

Implementations MUST favor simplicity, clarity, and incremental evolution. Teams MUST NOT add
premature abstractions, speculative structures, or overengineering for hypothetical future needs.
Every new dependency, architectural change, observability capability, infrastructure component, or
abstraction MUST have a concrete, recorded need and proportional justification. Preparing for
evolution means preserving clear options, not implementing them in advance.

### II. Type-Safe, Bounded Responsibilities

TypeScript is the primary implementation language. Code MUST be readable, use meaningful types,
and assign clear responsibilities to each module. `pirafood-contracts` MUST contain only contracts
genuinely shared across applications; it MUST NOT become a channel for unnecessary implementation
sharing. This keeps ownership explicit while allowing contracts to evolve independently.

### III. Server Authority and Tenant Isolation

The backend is the final authority for critical business rules, authorization, operation integrity,
and data access. Authentication and authorization MUST be implemented and reviewed as distinct
responsibilities. Data and resources belonging to one establishment MUST NOT be read or modified
by another establishment unless explicit authorization permits it. These controls protect the
integrity and isolation of every tenant regardless of frontend behavior.

### IV. Secure, Explicit, Durable Boundaries

Security MUST be considered from data modeling through implementation. PostgreSQL and Prisma are
the persistence foundation; schema changes MUST use versioned migrations that preserve data
integrity. REST APIs MUST expose explicit contracts, validate input, return appropriate HTTP status
codes, and provide OpenAPI/Swagger documentation when applicable. Explicit boundaries make
security, compatibility, and failure behavior reviewable.

### V. Accessible Interface and Meaningful Confidence

The frontend MUST be mobile-first, responsive, accessible, and consistent. UI implementations MUST
consult and respect `docs/design-system/foundation.md`, using its semantic tokens, patterns, and
existing components before creating styles or abstractions.

Frontend implementation MUST follow the engineering conventions documented in
`docs/engineering/frontend-conventions.md`. These conventions define the established organization
and implementation patterns for frontend code and MUST be evolved incrementally as concrete needs
emerge.

Tailwind CSS and shadcn/ui are the UI foundation. Accessibility is an engineering requirement.
Tests MUST prioritize confidence in relevant behavior and risks over artificial coverage targets.

## Technical Constraints

Product rules specific to features MUST live in their respective Specs, not in this Constitution.
Implementations MUST reference the authoritative source instead of duplicating its content across
Constitution, Specs, Plans, documentation, Agents, Skills, and prompts. This Constitution governs
durable engineering principles only; feature-specific behavior, such as orders, products, carts, or
availability, is out of scope.

## Delivery and AI-Assisted Development

Relevant features MUST use Spec-Driven Development with distinct responsibilities for Constitution,
Specs, Plans, Tasks, checklists, tests, and code. Requirements, planning, implementation, and tests
MUST remain traceable. GitHub Spec Kit organizes this process. Custom Agents, Skills, and Subagents
MUST be used only when they provide a concrete specialized responsibility or benefit. AI-assisted
work MUST NOT invent requirements, business rules, abstractions, or architectural changes absent
justification in project artifacts. AI context MUST follow progressive disclosure by consulting only
sources relevant to the current task. Process rigor MUST be proportional to change risk, complexity,
impact, and ambiguity.

A feature MUST NOT be considered complete solely because implementation tasks are finished. Applicable tests, lint, build, acceptance criteria, contracts, migrations, and Constitution compliance MUST be validated before completion.

## Governance

This Constitution supersedes conflicting engineering guidance. Any amendment MUST document its
rationale, affected principles, migration or compliance implications, and version increment in the
Sync Impact Report. Amendments require review against existing Specs, Plans, Tasks, and applicable
design-system guidance before adoption.

Versioning follows semantic versioning: MAJOR for incompatible removal or redefinition of a
principle; MINOR for a new principle or materially expanded durable guidance; PATCH for
clarifications and non-semantic refinements. Every relevant planning, implementation, and review
activity MUST assess compliance with this Constitution. Exceptions MUST be explicit, narrowly
scoped, justified, and revisited when their original constraint changes.

**Version**: 1.0.0 | **Ratified**: 2026-08-29 |
**Last Amended**: 2026-08-29
