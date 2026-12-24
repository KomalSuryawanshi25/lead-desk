# Incidents

## 0. `npm test` failed before any change (not one of the six)

- **Found:** ran `npm test` on a fresh clone with Node 22.
- **Cause:** `node --test test/` treats `test/` as a file to run on Node 22, not a folder to search.
- **Fix:** the script is now `node --test`, which finds the test files itself.

## 1. Late-night leads missing from the summary

- **Found:** compared the two ends of the date window in `digestWindow`. The end had `+05:30`, the start did not. A test run with `TZ=UTC` reproduced it.
- **Cause:** a time without an offset is read in the server's time zone. AWS Lambda runs in UTC in every region, so the window started at 05:30 IST. Leads from 00:00 to 05:30 IST never appeared in any summary. The README and the code comment wrongly said the clock was IST.
- **Fix:** added `+05:30` to the start and corrected the README.
- **Note:** summaries already sent are not re-sent.

## 2. "Leads today" drops to zero on the live site

- **Found:** the counter was a variable in `app.js`. The README says Lambda runs several copies and shuts idle ones down.
- **Cause:** each copy kept its own count, and a new copy started at zero. A laptop runs one long-lived process, so it looked fine there. The day also rolled over at UTC midnight (05:30 IST).
- **Fix:** `/api/stats` now counts today's leads (IST) in the database.

## 3. Lead list takes several seconds

- **Found:** read the `GET /api/leads` handler and saw queries inside a loop.
- **Cause:** two extra queries per lead (owner name, note count). With 400 leads that is about 800 round trips of 10 ms, roughly 8 seconds.
- **Fix:** one query with a join and a count subquery, plus an index on `notes.lead_id` (migration 004).
- **Later:** the list is not paginated, so the response still grows with the number of leads.

## 4. Sales manager sees Accounts leads

- **Found:** compared `leadScope` with the rules in the comment above it, then checked every route that reads a lead.
- **Cause:** managers got the same "everything" filter as admins. Separately, opening a lead or adding a note by id checked no permissions, so any signed-in user could reach any lead.
- **Fix:** managers are limited to their team, and both by-id routes use the same rule. They return 404 so that they do not reveal which ids exist.
