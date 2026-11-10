# Nolvya One Enterprise — Fase 1

Implementação incremental sobre PHP/MySQL e o editor Next existente. Somente esta fase é executável nesta entrega. Chamados, escalas, qualidade, mensagens diretas e inventário aguardam aprovação das fases seguintes.

## Arquitetura e limites

- `NolvyaBridge`: integração pequena com navegação, configurações e identidade da sessão atual; não substitui o estado dos documentos.
- `NoviaState.snapshot`: visão imutável para apresentação, com perfil real, simulação, abas, notificações e versão. O cliente não é autoridade de permissões.
- `enterprise.php` → `Enterprise.php`: API autenticada, CSRF, validação de entrada, autorização em cada chamada, isolamento por workspace e projeto, transações e controle otimista de versão.
- `enterprise_workspaces`: tabela independente por workspace. Não modifica `users`, `user_states`, hashes de senha, documentos nem tabelas de equipe. GET não cria tabelas. A primeira escrita autorizada de um Gestor provisiona apenas esta tabela com CREATE TABLE IF NOT EXISTS, fora da transação. A migração equivalente está em `database/migrations/20261110_enterprise_phase1.sql`. Não exige reset nem migração dos dados antigos.
- “Global” significa todos os projetos do workspace autorizado, nunca todos os clientes do sistema. A fronteira atual de associação é o workspace; associação granular de pessoas a projetos será implementada na Fase 5.
- Proprietário e membros legados `manager` mantêm perfil Gestor. Membros `reader` são Usuários, podendo receber a especialização TI em Ferramentas. TI não ganha permissão para editar os documentos Next indiscriminadamente. Não existe cadastro público de Gestor pelo seletor.
- O seletor aparece para o Gestor e simula Usuário/TI na interface. O servidor sempre usa a sessão real. A simulação bloqueia edição dos documentos Next; não grava papéis.
- Somente Gestores criam, configuram, publicam, ocultam e arquivam abas. Usuário nunca edita conteúdo ou estrutura. TI edita conteúdo das abas publicadas que explicitamente concedem `edit: it`.
- Templates das fases 2–5 são apresentados como futuros e não podem ser instanciados pela API. Aba customizada funciona integralmente agora, com conteúdo de texto, publicação e notificações.
- Notificações internas usam polling a cada 10 segundos enquanto a página está visível, com atualização imediata após escrita local. Não são web push, SSE nem mensagens externas. Destinatários são resolvidos a partir das permissões atuais; ocultar/revogar acesso também remove o aviso da visão do destinatário. Recibos são individuais e persistentes.
- Arquivar preserva conteúdo no servidor e remove a aba da navegação. Retenção operacional nesta fase: 150 abas incluindo arquivadas, 200 avisos e 500 eventos de auditoria por workspace. A tela mostra os 50 eventos mais recentes; não representa um sistema de auditoria imutável.
- Edições conflitantes recebem HTTP 409 e não sobrescrevem dados. Rascunhos de conteúdo permanecem na tela em caso de erro. Textos são renderizados escapados; não há execução de scripts fornecidos pelos usuários.

## Estado persistido da Fase 1

```json
{
  "schema": 1,
  "modules": [{
    "id": "module-id", "workspaceId": "workspace-id", "projectId": null,
    "template": "custom", "name": "Procedimentos", "icon": "🧩", "color": "#9c8bff",
    "description": "Orientações da operação", "status": "published",
    "permissions": {"view": ["user", "it", "manager"], "edit": ["manager"]},
    "notifyOnUpdate": true, "content": "Texto publicado", "createdAt": 1794340000000, "updatedAt": 1794340000000
  }],
  "roles": {"tecnico@empresa.com": "it"},
  "notifications": [{"id": "notice-id", "moduleId": "module-id", "title": "Conteúdo atualizado", "message": "Procedimentos", "createdAt": 1794340000000}],
  "receipts": {"pessoa@empresa.com": {"notice-id": 1794340000001}},
  "audit": [{"id": "event-id", "actor": "gestor@empresa.com", "action": "saveContent", "moduleId": "module-id", "at": 1794340000000}]
}
```

Identidade em `users.id/email/display_name` e vínculo ao workspace em `team_workspaces`, no payload de membros do proprietário e no índice `team_members` já existentes. E-mail é a chave de associação legada; uma evolução futura pode migrar para IDs imutáveis. Campos `owner_user_id`, `workspace_id` e `version` ficam nas colunas da tabela, não são aceitos do cliente como prova de acesso. A resposta da API omite papéis de terceiros e auditoria para não Gestores e entrega somente as abas e notificações permitidas.

## Contratos reservados às próximas fases (não implementados)

```json
{
  "users": [{"id": "users.id", "name": "users.display_name", "memberships": [{"workspaceId": "workspace-id", "projectIds": ["project-id"], "role": "user", "active": true}]}],
  "tickets": [{"id": "ticket-id", "workspaceId": "workspace-id", "projectId": "project-id", "moduleId": "module-id", "requesterId": "users.id", "stationId": "station-id", "category": "hardware", "urgency": "high", "description": "Falha", "attachments": [], "status": "open", "assigneeId": null, "slaDueAt": "2026-11-11T12:00:00Z", "events": []}],
  "snippets": [{"id": "snippet-id", "moduleId": "module-id", "title": "Diagnóstico", "language": "bash", "code": "pwd", "authorId": "users.id", "revision": 1}],
  "schedules": [{"id": "schedule-id", "workspaceId": "workspace-id", "projectId": "project-id", "moduleId": "module-id", "timezone": "America/Sao_Paulo", "status": "draft", "revision": 1, "publishedAt": null, "shifts": [{"userId": "users.id", "startAt": "2026-11-11T11:00:00Z", "endAt": "2026-11-11T19:00:00Z", "kind": "work"}]}],
  "breaks": [{"id": "break-id", "scheduleId": "schedule-id", "userId": "users.id", "kind": "meal", "plannedStartAt": "2026-11-11T15:00:00Z", "durationMinutes": 60, "actualStartAt": null, "actualEndAt": null}],
  "evaluations": [{"id": "evaluation-id", "projectId": "project-id", "subjectId": "users.id", "reviewerId": "users.id", "checklistVersion": 1, "answers": [], "score": 100}],
  "feedbacks": [{"id": "feedback-id", "evaluationId": "evaluation-id", "recipientId": "users.id", "actionPlan": "Orientações", "acknowledgedAt": null}],
  "assets": [{"id": "asset-id", "stationId": "station-id", "projectId": "project-id", "kind": "pc", "status": "operational"}]
}
```

Todos os módulos futuros terão chave de workspace e referências validadas no servidor. Anexos precisarão de armazenamento privado e autorização própria. Ciência de feedback será um recibo autenticado e auditado; assinatura eletrônica com efeitos legais exige desenho específico, não um simples clique denominado assinatura digital.

## Validação

`node --check public/assets/app.js`, `node --check public/assets/enterprise.js`, `node --test tests/enterprise_phase1.test.cjs`, `php tests/enterprise_phase1_test.php` e `php tests/enterprise_mysql_test.php` no MySQL descartável do CI. O último teste verifica que o payload e a versão dos documentos não se alteram pelas ações Enterprise, além de isolamento, TI, recibos e conflito 409. Nunca executar testes de banco contra produção.

Fundamentos: [OWASP — autorização por requisição](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [PHP — transações e commits implícitos em DDL](https://www.php.net/manual/en/pdo.transactions.php).
