# Measuring Runner authentication writes

Run `pnpm --filter @nocobase/app-plugin-agents test runner-authentication-cost --reporter=verbose` with `NOCOBASE_TEST_DB_DIALECT=postgres` against an isolated PostgreSQL database. The fixture registers one Runner, starts one run and sends an events report, lease renewal and claim concurrently. It repeats the three requests 29,999 milliseconds later on the fixture clock. The harness counts database statements through the connection's query event after setup and before running the timestamp assertions. Use the same test with the base branch's Runner service and routes for the baseline.

| Six Runner requests on PostgreSQL 16         | Baseline | Throttled |
| -------------------------------------------- | -------: | --------: |
| Total SQL statements                         |       54 |        44 |
| `ag_runners.last_seen_at` updates            |        6 |         1 |
| `ag_runner_credentials.last_used_at` updates |        6 |         1 |

The 30-second window is per service instance and per row. A throttled authentication performs the same reads as a read-only authentication and adds no locks or transactions. Heartbeats still update the Runner report and refresh its last-seen timestamp. A claim that wakes after waiting rechecks authorization without refreshing the timestamps. The Runner sends a heartbeat every 15 seconds by default, and the sweeper marks a Runner offline after 150 seconds of silence.
