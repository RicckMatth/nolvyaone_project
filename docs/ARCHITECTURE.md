# Arquitetura

```text
Browser / Nolvya UI
       ↓
PHP Session + CSRF
       ↓
public/index.php + API
       ↓
Auth / WorkspaceRepository / Validator
       ↓
PDO prepared statements
       ↓
MySQL
```

O frontend continua responsável por gráficos, constelações, Flow Canvas, Simulation, Radar, notas e interações locais. O servidor é a fonte de verdade do workspace persistido.

O payload preserva a arquitetura conceitual existente:

`ENTITY → RELATIONSHIP → EVENT → CONTEXT → INSIGHT → ACTION → HISTORY`

A versão de servidor é incrementada a cada salvamento. Se duas sessões tentarem salvar a mesma versão, o backend retorna `409 Conflict` para evitar sobrescrita silenciosa.


## Tutorial contextual

O progresso do tutorial é uma preferência do usuário, não do workspace inteiro. `user_tutorial_preferences` usa `(user_id, workspace_id, page_key)` como chave para que “não mostrar novamente” seja independente por pessoa e por página. O frontend recebe as preferências no bootstrap e sincroniza alterações em `/api/tutorial.php`, com fallback local somente quando a sincronização não estiver disponível.
