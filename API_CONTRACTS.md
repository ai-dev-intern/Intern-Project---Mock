# API contracts

The source of truth is [contracts.ts](src/services/api/contracts.ts), supported by [content.ts](src/types/content.ts). Adapter methods resolve with typed values and reject with `ServiceError` when request validation or infrastructure fails.

| Service           | Method and ContentStudio gateway route | Input                               | Output                  |
| ----------------- | -------------------------------------- | ----------------------------------- | ----------------------- |
| ContentService    | PUT /content/:id                       | Draft                               | Draft                   |
| AIService         | POST /ai/generate                      | GenerateRequest                     | Platform-to-Version map |
| PlatformService   | GET /platforms                         | —                                   | Account[]               |
| PlatformService   | POST /platforms/:id/connect            | Account ID in route                 | Account                 |
| PlatformService   | DELETE /platforms/:id/connection       | Account ID in route                 | Account                 |
| DraftService      | GET /drafts                            | —                                   | Draft[]                 |
| DraftService      | POST /drafts                           | Draft                               | Draft                   |
| DraftService      | DELETE /drafts/:id                     | Draft ID in route                   | Empty                   |
| DraftService      | POST /drafts/:id/duplicate             | Draft ID in route                   | Draft                   |
| PublishingService | POST /publishing                       | PublishRequest                      | Publication[]           |
| PublishingService | GET /publishing/history                | —                                   | Publication[]           |
| PublishingService | POST /publishing/:id/retry             | Publication ID in route             | Publication             |
| SchedulingService | POST /scheduling                       | PublishRequest with future ISO date | Publication[]           |
| SchedulingService | DELETE /scheduling/:id                 | Publication ID in route             | Publication             |
| AnalyticsService  | GET /analytics                         | —                                   | Analytics               |
| ReadinessService  | POST /readiness                        | platform, version, limit, audience  | Readiness               |

`GenerateRequest` includes the idea, requested targets, per-platform configuration in the draft, revision, and optional interview answers. `PublishRequest` includes the approved draft, platform-specific configuration, and LinkedIn character limit. Scheduling includes `scheduledFor` in ISO 8601 UTC.

Publication results have individual status, date, account ID, and optional error. Validation or disconnection can fail one platform and leave the other publication results intact. Missing approval and invalid schedule times reject the entire request before recording publication results. `processDue()` is local execution in mock mode, with due processing owned by the gateway in production.

The simulator can return 400, 401, 408, 429, and 500, and separately models partial failure. The inspector summarizes arrays and text lengths, discards sensitive fields, and keeps its bounded request history in memory.
