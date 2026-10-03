# Segurança

- Senhas: `PASSWORD_DEFAULT` do PHP.
- SQL: PDO com prepared statements e emulação desativada.
- CSRF: token por sessão em toda mutation do backend.
- Sessão: HttpOnly, SameSite=Lax, Secure em HTTPS e regeneração no login.
- Autorização: o workspace é resolvido a partir da sessão e conferido em `workspace_members`; o cliente não escolhe `workspace_id`.
- XSS: o frontend existente mantém `esc()` para conteúdo do usuário; páginas PHP usam `htmlspecialchars`.
- CSP: scripts inline recebem nonce; `unsafe-eval` não é permitido.
- Rate limit: 5 falhas de login por combinação e-mail/IP em 15 minutos.
- Secrets: somente `.env`, fora do web root.
- Logs: não registrar senha, CSRF, cookies ou segredo do banco.
- Produção: `APP_DEBUG=false` e HTTPS obrigatório.

## Limitação consciente desta entrega

As regras avançadas de domínio ainda são executadas majoritariamente no frontend atual e o backend valida o envelope/estrutura do workspace antes de persistir. Para um ambiente com múltiplos colaboradores simultâneos, a próxima etapa ideal é normalizar entidades críticas (projects/tasks/goals/bills/relationships) e mover cada mutation para endpoints específicos com Policies/ACLs.
