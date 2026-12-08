# Architecture

```mermaid
flowchart LR
  UI[React feature routes] --> Contract[Typed service contracts]
  Contract --> Mock[Mock adapter]
  Contract --> Gateway[HTTP gateway adapter]
  Mock --> Repo[LocalStorage repository]
  Mock --> Rules[Generation and readiness rules]
  Gateway --> Server[Future ContentStudio gateway]
  Server --> Providers[Postiz and custom services]
```

## Source boundaries

| Area                                                | Responsibility                                                        |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `src/app`                                           | Environment and route composition                                     |
| `src/components/ui`                                 | Source-owned shadcn-style button and dialog primitives                |
| `src/components/shared` and `src/components/layout` | Navigation, feedback, page sections and common display components     |
| `src/features`                                      | Lazy-loaded pages, platform editors, publishing and product workflows |
| `src/types` and `src/services/api`                  | Domain models, service interfaces and the HTTP adapter                |
| `src/services/mock` and `src/mocks`                 | Simulated handlers, storage, fixture creation and status injection    |
| `src/services/ai` and `src/services/publishing`     | Pure generation, validation and publishing transition logic           |
| `src/stores`                                        | Zustand workspace preferences, developer flags, and notifications     |
| `src/hooks`                                         | Shared asynchronous resource handling                                 |
| `src/styles`                                        | Tailwind and theme tokens                                             |

Draft content, selection, per-platform settings, generation undo and in-flight requests are scoped to the editor. Draft and publication records live behind service contracts. The mock adapter commits per-platform publication outcomes in one repository write. Mock scheduling processes due posts when the app opens, receives focus or reaches its next polling interval. Browser simulation requires an open app to process posts.

The mock generator uses supplied text and configurable templates. Language selects localized template text while preserving the supplied facts in their original language. Validation uses deterministic rules, and the assessment section provides separately labelled mock suggestions. Weekly progress counts simulated publications from the start of the local calendar week.

The demo snapshot belongs to a browser origin and has no shared, multi-user synchronization. Draft timestamps protect against stale updates within the mock repository. A future backend should enforce workspace ownership, version checks, and publish idempotency across clients.
