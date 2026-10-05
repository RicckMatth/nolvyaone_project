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

## Atomic Workspace Versioning (Optimistic Locking)

A segurança concorrencial durante gravações simultâneas de estado do workspace baseia-se num padrão estrito de **Atomic Compare-and-Swap** no banco de dados.

O fluxo de sincronização obedece as seguintes invariantes:
1. Cliente envia `expectedVersion` (a versão em que o estado atual se baseia).
2. O servidor prepara um `UPDATE workspace_states SET version = new_version ... WHERE version = expectedVersion`.
3. O servidor analisa a quantidade de linhas afetadas:
   - Se `rowCount() === 1`: O _lock_ teve sucesso, a versão evoluiu para `N+1` e o payload foi persistido, sendo a transação finalizada com a eventual gravação do Snapshot.
   - Se `rowCount() === 0`: Ocorre falha estrita (ou não existe o workspace `STATE_NOT_FOUND` ou a versão já foi defasada por uma requisição concorrente `VERSION_CONFLICT`).
4. Em conflito (409 Conflict), as alterações perdedoras na disputa não corrompem o estado da base nem os timestamps (`updated_at`), forçando o cliente a recarregar o sistema e tentar novamente. O versionamento garante integridade atômica independentemente do comportamento no Node/JS Frontend.

## Workspace Authorization Flow

O fluxo garante que a segurança seja aplicada antes de qualquer processamento de persistência de negócio:

```
Auth (Identidade do Usuário)
↓
CSRF (Prevenção de Requisição Falsa)
↓
Membership (Resolvido no Banco: Usuário pertence ao Workspace?)
↓
Role (Obtido de workspace_members.role)
↓
WorkspacePolicy (Garante que a Role possui permissão para a mutation, Fail Closed para desconhecidos)
↓
Mutation (Ex: saveState, saveOnboarding)
```

Quaisquer novos endpoints de escopo global no workspace com permissões de gravação (`WORKSPACE-SCOPED WRITE`) devem obrigatoriamente validar a ação através da `WorkspacePolicy`.

## Transactional Domain Projection

Para viabilizar consultas relacionais eficientes no servidor, as entidades e relacionamentos contidos no agregado monolítico (payload) são normalizados no momento do salvamento. Este processo de projeção é estritamente derivado e não altera a fonte da verdade (`workspace_states.payload`).

```text
Browser AppState
↓
WorkspaceValidator
↓
Atomic workspace CAS
├─ workspace_states.payload
├─ entities projection
├─ relationships projection
├─ projection metadata
└─ snapshot
↓
COMMIT
```
