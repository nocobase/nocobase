# Measuring run usage reports

Measure `reporting.usage` on the same isolated PostgreSQL database before and after the change. Apply the Agents migrations, seed runs and usage, and run `ANALYZE` on both tables. Drop the new usage date index for the baseline and restore it for the new service. Keep the baseline and new service on the same Node.js process, driver, database and fixture. Time each complete service call, including database round trips, row decoding, prices, report formatting and agent names. Count statements through the database client's query event. Warm each service once, take five sequential samples and compare the median. Compare the full report objects.

Use the default 30 UTC days. Measure the all-runs reader grouped by agent with `series: true` and a member grouped by project with `series: false`. The fixtures used 14 agent keys and 14 coding-tool/model combinations, mixed priced and unpriced usage, and one percent extra usage records linked to existing runs in the selected range. The member started half the runs. An SQL visibility predicate checked a table containing 80% of the 5,000 subject IDs. The member’s runs on hidden subjects appeared in the unnamed group. Run summaries had 2,000 characters of synthetic text. PostgreSQL 16.15 ran on the same Linux machine over the loopback interface.

| Usage rows / days | Report            | Rows in 30 days | Baseline median | SQL median | Speedup | Statements |
| ----------------- | ----------------- | --------------: | --------------: | ---------: | ------: | ---------: |
| 50,000 / 51       | All runs by agent |          37,143 |      1,231.9 ms |   141.8 ms |   8.69× |     78 → 5 |
| 50,000 / 51       | Member by group   |          37,143 |        617.3 ms |   217.4 ms |   2.84× |     40 → 5 |
| 500,000 / 365     | All runs by agent |          41,096 |        825.1 ms |   152.9 ms |   5.40× |     77 → 5 |
| 500,000 / 365     | Member by group   |          41,096 |        441.6 ms |   421.1 ms |   1.05× |     40 → 5 |

All four comparisons returned equal report objects. These service timings exclude HTTP transport and authentication. The group case includes the SQL subject bound and a fixture implementation of subject descriptions. Typical work includes two usage statements for the series view, two price reads and one agent-name read. Separate daily or overlap totals and host subject policies can add reads. The report adds no writes, explicit locks or transactions. The group picker issues a distinct-subject read and resolves visible groups through the host. It skips the database when no subject kind provides report groups.

If a cost is close enough to a half-millionth for floating-point addition order to change the rounding, the report makes one additional read for the ordered token inputs. Run counts, durations and price coverage still use the SQL totals.

The SQL aggregate path is enabled for PostgreSQL, SQLite and the MySQL driver used by MySQL and MariaDB. Null source fields are matched with `IS NULL`. Other source values are bound as parameters. Reports with some priced sources and more than 200 unpriced source combinations use the detail aggregator to stay within SQLite's expression and parameter limits. Kingbase and OceanBase also use the detail aggregator.
