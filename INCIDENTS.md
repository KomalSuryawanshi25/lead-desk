# Incidents

## 0. `npm test` failed before any change (not one of the six)

- **Found:** ran `npm test` on a fresh clone with Node 22.
- **Cause:** `node --test test/` treats `test/` as a file to run on Node 22, not a folder to search.
- **Fix:** the script is now `node --test`, which finds the test files itself.
