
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

## Production Boundary Hardening

- **Production Debug Fail-safe:** Em produção (`APP_ENV=production`), o `display_errors` é forçado a `0`, mesmo se `APP_DEBUG=true` for definido acidentalmente. O `bin/check.php` detectará e reprovará a aplicação.
- **Session Strict Mode:** `session.use_strict_mode = 1`, `session.use_only_cookies = 1` e `session.use_trans_sid = 0` garantem mitigação avançada de fixação de sessão.
- **Secure Cookies:** O cookie de sessão tem os atributos `HttpOnly`, `SameSite=Lax` e, em produção, `Secure` é obrigatório.
- **CSRF Rotation:** O token CSRF é explicitamente rotacionado em transições de autenticação (login e registro).
- **No-Store:** Páginas autenticadas e com dados sensíveis utilizam cabeçalhos de controle de cache `Cache-Control: no-store, private, max-age=0` e `Pragma: no-cache`.
- **Exception Hygiene:** Exceções internas (PDOException, RuntimeException) são ocultadas da interface. Mensagens genéricas com ID de requisição são devolvidas, evitando vazamento de SQLSTATE ou nomes de tabelas.
- **Safe Logging:** Erros não esperados são registrados localmente no servidor junto ao Request ID, sem exposição de payload sensível (senhas, cookies ou DB passwords).

## Database Runtime Security

A inicialização e validação de comunicação com o banco de dados impõe segurança através de regras estritas:
- MySQL/MariaDB único runtime (sem fallback para SQLite).
- Uso obrigatório do driver `pdo_mysql`.
- Preservação do `native prepares` e desativação do emulador PDO.
- Configuração obrigatória do Charset para `utf8mb4`.
- Configuração obrigatória da sessão do banco para `UTC` (`+00:00`).
- Configuração inválida falha fechada (fail-closed), rejeitando completamente instâncias de `PDO` parciais no Singleton local do sistema se qualquer erro ocorrer na validação de rede ou driver.

## Limitação consciente desta entrega

As regras avançadas de domínio ainda são executadas majoritariamente no frontend atual e o backend valida o envelope/estrutura do workspace antes de persistir. Para um ambiente com múltiplos colaboradores simultâneos, a próxima etapa ideal é normalizar entidades críticas (projects/tasks/goals/bills/relationships) e mover cada mutation para endpoints específicos com Policies/ACLs.

## Secure Auth Test Bypass

Para facilitar o desenvolvimento e os testes do frontend, é possível configurar um bypass seguro que evita a tela de login.
Esta funcionalidade é controlada puramente via variáveis de ambiente. O código-fonte nunca deve ser alterado (`$id = 1`) para testes.

**Regras estritas:**
- Serve somente para desenvolvimento/testes.
- O bypass falhará imediatamente se `APP_ENV` não for `local`, `development` ou `testing`. Staging e outros não são suportados.
- **Nunca deve ser habilitado em produção**. O bypass falhará com erro.
- Não desabilita a proteção CSRF. As chamadas à API continuam seguras contra requests não intencionais.
- Não ignora a autorização baseada em workspace (WorkspaceRepository continua validando).
- Não cria usuários fake, exigindo que você configure explicitamente o `AUTH_TEST_USER_ID` para um usuário real existente no banco de dados.

**Para habilitar localmente:**
No seu arquivo `.env`:
```env
APP_ENV=local
AUTH_TEST_BYPASS=true
AUTH_TEST_USER_ID=1
```

## Workspace Roles & ACL

A segurança de autorização do workspace é garantida estritamente no backend. O nível de acesso (Role) provém da tabela de relacionamento `workspace_members`.

- **owner**: Pode ler o workspace, salvar o estado compartilhado, gerenciar o onboarding e salvar a própria preferência de tutorial.
- **admin**: Pode ler o workspace, salvar o estado compartilhado, gerenciar o onboarding e salvar a própria preferência de tutorial.
- **member**: Pode ler o workspace e salvar o estado compartilhado, mas não pode gerenciar o onboarding. Pode salvar a própria preferência de tutorial.
- **viewer**: Pode apenas ler o workspace e salvar a própria preferência de tutorial. Não pode alterar o estado compartilhado ou o onboarding.

Qualquer tentativa de alteração não autorizada é bloqueada antes de tocar no banco de dados e de incrementar o controle de versão (`optimistic locking`), retornando `403 Forbidden`. O backend ignora completamente qualquer payload ou header que tente forjar um "role" diferente do registrado em banco.
