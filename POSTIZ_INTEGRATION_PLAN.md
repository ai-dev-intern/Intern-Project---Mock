# Postiz integration plan

ContentStudio uses Postiz by Gitroom as a reference for cross-platform publishing. This standalone implementation uses its own source code and interface. The upstream repository identifies its current license as AGPL-3.0. Verify the license at the exact revision before reusing code and retain the applicable notices and attribution. [Postiz repository](https://github.com/gitroomhq/postiz-app) · [Upstream LICENSE](https://github.com/gitroomhq/postiz-app/blob/main/LICENSE)

## Reference, adaptation, and product features

| Area                 | Postiz capability                                                                  | ContentStudio scope                                                                             |
| -------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Platform connections | Account integration listing, settings, and user-approved OAuth or connection links | Mock accounts and an account-selection model                                                    |
| Publishing           | Create-now, schedule, and draft submission against connected integrations          | Unified approval followed by per-platform simulated statuses and retry                          |
| Analytics            | Integration and post analytics via the public API                                  | Demonstration activity, engagement, and weekly consistency views                                |
| Generation           | Postiz offers AI tooling                                                           | ContentStudio adds its own structured Interview-to-Post and per-platform generation preferences |
| Readiness            | Platform-specific integration settings and publishing requirements                 | Deterministic validation plus separately labelled mock assessment suggestions                   |
| Consistency          | Postiz provides publishing automation and scheduling                               | ContentStudio adds local weekly goals, reminders, and an idea bank                              |

[Postiz public API overview](https://docs.postiz.com/public-api/introduction) · [List integrations](https://docs.postiz.com/public-api/integrations/list) · [Create post](https://docs.postiz.com/public-api/posts/create)

## Proposed gateway mapping

1. Resolve ContentStudio account IDs server-side to Postiz integration IDs from the documented integrations list. Preserve workspace authorization and initiate connections through a documented user-approved OAuth or connection-link flow.
2. Translate an approved publish or schedule to the documented `POST /public/v1/posts` API. Map schedule to `type: schedule` and an ISO UTC date, immediate publish to `type: now`, and platform versions to `posts[]`. Each provider entry needs its integration ID, content values, uploaded media references, and documented provider settings.
3. Map LinkedIn hook, body, CTA, and tags to content. Confirm LinkedIn personal versus organization settings using the provider configuration. Map Reddit title, text or URL, subreddit, and flair through the documented Reddit settings schema. Implement separate WordPress, Dev.to, and Hashnode mappings for the blog model and verify required provider fields, rendering, and publication permissions in the target instance.
4. Store provider identifiers and per-platform outcomes on the server. The create response identifies accepted posts. Reconcile completion through documented status, list, or event capabilities before reporting a publication as successful. Retry individual failed submissions and keep an idempotency key on the gateway to avoid duplicate publishing.
5. Keep Postiz API keys, OAuth tokens, uploads, and approval enforcement in the gateway. Leave custom draft storage and AI templates behind their existing interfaces. Validate with a staging Postiz instance and deliberately approved test destinations before enabling live publishing.

[Postiz API authentication](https://docs.postiz.com/public-api/introduction) · [Provider payloads and create response](https://docs.postiz.com/public-api/posts/create)

The implemented HTTP adapter speaks the proposed ContentStudio gateway contract. A live gateway, provider-specific translation, OAuth callback handling, and real publishing are future integration work.
