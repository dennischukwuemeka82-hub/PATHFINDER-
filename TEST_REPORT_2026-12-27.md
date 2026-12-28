# PATHFINDER local test report — 27 December 2026

| Check | Result | Notes |
|---|---|---|
| Migration sequence | PASS | 8 migrations ordered 0001–0008 |
| Membership workflow static guardrails | PASS | 13 checks passed |
| PostgreSQL execution / RLS integration | NOT RUN | Requires PostgreSQL 16+ and migration credentials |
| NestJS compile / unit tests | NOT RUN | Dependency installation and environment configuration required |
| Payment sandbox | NOT RUN | Merchant test credentials and callback URL required; no Paystack merchant account currently available |
| WhatsApp delivery | NOT RUN | Meta Business credentials, approved templates and callback required |
| Full end-to-end acceptance | NOT PASSED | Must not invite public applicants yet |
| Production deployment | NOT DEPLOYED / NOT VERIFIED | No hosting or domain access was supplied in this build session |

The static tests establish only that selected source-level invariants and migration naming/order checks pass. They do not establish runtime correctness, database security, provider connectivity, or production readiness.
| PWA service-worker JavaScript syntax | PASS | `node --check` |
| HTML parser structural pass | PASS | Python standard-library HTMLParser; not a browser rendering test |
| Local HTTP server smoke test | NOT RUN | This build container did not accept localhost HTTP connections; test on the user's machine or staging host |


## Administrator dashboard / secure API follow-up

- Administrator guard strengthened to require the `administrator` role and `publications.manage` permission.
- Live database now seeds the administrator role/capability; no user has been assigned the role.
- Live finance transaction purpose constraint now permits publication checkout.
- PostgreSQL pool TLS defaults to certificate verification; readiness endpoint performs a database query.
- Static admin checks: 9/9 passed; membership/payment checks: 15/15 passed; TypeScript syntax transpile: 28 files, zero syntax diagnostics; admin inline JavaScript passed `node --check`.
- Full NestJS production build and HTTP end-to-end test remain blocked: package installation timed out, no Railway project is visible to the connected integration, and backend secrets / a database connection string are not configured in a hosting environment. No administrator assignment exists. Do not treat this package as production-ready.
