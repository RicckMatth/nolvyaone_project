# Nolvya One Architecture

## Server Bootstrap Flow (Safe Recovery / Zero Data Loss)

1. **Server Bootstrap** (`window.__NOLVYA_BOOTSTRAP__`)
2. **Classify** (New vs. Existing Workspace based on `workspaceState` and `workspaceVersion`)
3. **Migrate** (`MigrationService.migrateToCurrent` for schema < 3)
4. **Validate** (`SchemaService.validate` prevents garbage or partial structures)
5. **Normalize** (e.g. `normalizeBills()` handles nested structures)
6. **Initialize Derived State** (e.g. `committedDomain`, `historyRevision`)
7. **Ready** (`BootState.phase = "ready"`, `dirty = false`)
8. **Render** (Initialize UI with safe `AppState`)
9. **User Mutation** (e.g. user updates a Task)
10. **Dirty** (`BootState.dirty = true` -> schedules `NolvyaServer.queueSave()`)
11. **Server Acknowledgement** (`POST /api/save.php` returns 200/2xx)
12. **Clean** (`BootState.dirty = false` cleared by `sendState` upon HTTP success)

**Key Safety Principles:**
* `AppState` is strictly kept `null` before validation passes.
* Load failures enter a **Safe Recovery Mode** (no overwrite with `seed()`).
* Save operations are guarded against running when `BootState.phase !== "ready" && BootState.phase !== "new"`.
* Missing server response or 409 Conflict leaves `BootState.dirty = true` so synchronization is never prematurely considered successful.

## Database Flow

```
Browser (JS AppState)
  ↓ HTTP/HTTPS API calls
PHP 8.2+
  ↓ PDO MySQL Extension
MySQL 8.x / MariaDB (InnoDB)
```
