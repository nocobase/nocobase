# Measuring run usage reports

Measure `reporting.usage` on the same isolated PostgreSQL database with the pre-aggregation service from the target branch and the current service. Apply the Agents migrations, seed runs and usage with the stored UTC day and duration, and run `ANALYZE` on both tables. Drop the `(createdAt, runId)` usage index for the baseline and restore it for the current service. Keep both services in the same Node.js process on the same driver and fixture. Time each complete call, including database round trips, row decoding, prices, report formatting and agent names. Count statements through the database client's query event. Warm each case once, take five sequential samples and compare the median. Compare the complete report objects.

Use the default 30 UTC days ending on 2026-10-31. Measure the all-runs reader grouped by agent and by model with `series: true`, and a member grouped by project with `series: false`. For the model comparison, seed the same fixtures without the derived fields, run the backfill, then analyze both tables before timing the reports. The fixtures used 14 agents and 14 tool/model combinations, mixed priced and unpriced usage, and about 1% extra usage records linked to existing runs in the selected range. The member started half the runs. An SQL visibility predicate checked a table containing 80% of the 5,000 subject IDs; the member's runs on hidden subjects appeared in the unnamed group. Run summaries had 2,016 characters of synthetic text. PostgreSQL 16.16 ran in a local container and Node.js 24.21.0 connected over loopback.

| Usage rows / days | Report            | Rows in 30 days | Baseline median | SQL median | Speedup | Statements |
| ----------------- | ----------------- | --------------: | --------------: | ---------: | ------: | ---------: |
| 50,000 / 51       | All runs by agent |          37,143 |        708.2 ms |   115.1 ms |   6.15× |     78 → 6 |
| 50,000 / 51       | All runs by model |          37,143 |        771.7 ms |   147.3 ms |   5.24× |     77 → 8 |
| 50,000 / 51       | Member by group   |          37,143 |        524.4 ms |   140.1 ms |   3.74× |     40 → 6 |
| 500,000 / 365     | All runs by agent |          41,096 |        782.0 ms |   148.3 ms |   5.27× |     86 → 6 |
| 500,000 / 365     | All runs by model |          41,096 |        809.5 ms |   268.3 ms |   3.02× |     85 → 8 |
| 500,000 / 365     | Member by group   |          41,096 |        509.2 ms |   338.3 ms |   1.51× |     44 → 6 |

All comparisons returned equal report objects against the service at `f4903ea4dd9`. Timings exclude HTTP transport and authentication. The group case includes the subject bound and its fixture `describe` implementation. The agent cases read prices and subscriptions, token buckets, distinct runs with duration, mixed-price coverage, and agent names. Reports add zero writes, locks or transactions. The group picker reads distinct visible subjects and resolves their groups through the host.

The report uses QueryAdapter on every dialect. The date index serves the time filter, and the stored UTC day is the trend key. Run count and duration use a semi-join for dimensions that assign each run to one bucket. For model, tool and day, SQL counts distinct runs and returns distinct dimension/run pairs for summing duration. Typical mixed-price coverage is one distinct-run query per projection. Large source lists use bounded parameter batches and merge run identities across them. Summing tokens before pricing can change the last reported decimal place at a floating-point rounding boundary.

## Upgrade timing

Migration `202611290001_ag_usage_report_fields` backfills the UTC day and duration in primary-key order, up to 333 rows per batch. JavaScript computes the values and a single parameterized `CASE` update commits each nonempty batch in its own transaction. Each updated row uses three bindings, for at most 999 bindings per statement. Missing start or finish times leave duration unset. The fields are nullable for hosts that write these tables directly. Such writers must supply `day` and, when both timestamps exist, `durationMs` to include their rows accurately in daily trends and run durations.

On the local PostgreSQL fixture, time the migration from start through history recording, excluding seed and verification time. Time each backfill separately from its first to its final batch query. Verify every stored day and duration against the original timestamps.

| Usage rows | Run rows | UTC day backfill | Duration backfill | Batched migration total | Previous total |
| ---------: | -------: | ---------------: | ----------------: | ----------------------: | -------------: |
|     50,000 |   49,629 |            2.2 s |             3.1 s |                   5.5 s |         63.4 s |
|    500,000 |  499,590 |           15.3 s |            31.9 s |                  47.4 s |        767.6 s |

Both implementations used the same PostgreSQL fixtures and timing method. Actual upgrade time depends on write latency and the number of historical rows.

## Model collation

On MySQL, MariaDB and other databases using a case-insensitive collation for the model column, model IDs that differ only in case within the same provider can be grouped together. The resulting buckets can change reported duration, estimated cost and the number of fully priced runs, including in reports grouped by agent. A case-sensitive model column collation would preserve distinct model IDs if this needs to be addressed in a future change.
