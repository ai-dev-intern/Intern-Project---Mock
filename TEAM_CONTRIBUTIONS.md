# Team contributions and file ownership

This is the proposed ownership map for a five-member team.

| Owner                         | Area                                                                        | Primary paths                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| M1 · Team Lead, QA & DevOps   | Toolchain, CI, release gates, integration coordination, simulation controls | Root configuration, `e2e/`, `src/tests/`, `src/features/developer/`, `TEST_REPORT.md`                                                  |
| M2 · Frontend & UI/UX         | Layout, navigation, dashboard, composer UI and platform previews            | `src/components/`, `src/styles/`, `src/features/dashboard/`, `src/features/composer/`, `src/features/platforms/`                       |
| M3 · Backend & Database       | API contracts, persistence, status workflows and provider gateway           | `src/types/`, `src/services/api/`, `src/services/mock/`, `src/features/publishing/`, `src/features/scheduling/`                        |
| M4 · AI & Content Engineering | Transformation templates, content rules and assessment                      | `src/services/ai/`, `src/services/publishing/readiness.ts`, `src/features/readiness/`                                                  |
| M5 · Full-Stack Product & USP | Interview workflow, ideas and publishing consistency                        | `src/features/ai-studio/`, `src/features/idea-bank/`, `src/features/consistency/`, `src/features/analytics/`, `src/features/settings/` |

Coordinate changes to `src/app/`, `src/stores/`, shared types and service composition with the relevant owners. Keep a contract change and its mocks and tests in the same pull request. Ask the contract owner and one caller owner to review changes that cross service boundaries.
