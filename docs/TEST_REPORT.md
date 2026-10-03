# Test Report

## Executado nesta geração

- `php -l` em todos os arquivos PHP: **PASS**.
- Extração do JavaScript principal do template adaptado + `node --check`: **PASS**.
- Verificação estática de que `nolvya_state` usa o adaptador de servidor e não o reset local de teste: **PASS**.
- Verificação de CSRF em save/onboarding/logout: **PASS por inspeção**.
- Prepared statements PDO e `ATTR_EMULATE_PREPARES=false`: **PASS por inspeção**.

## Não executado neste ambiente

O container disponível não possui driver `pdo_mysql`, portanto não foi possível executar integração real com MySQL aqui. Antes de produção, execute no HostGator/staging:

1. importar `database/schema.sql`;
2. rodar `php bin/check.php`;
3. criar usuário;
4. concluir onboarding;
5. criar projeto/tarefa/conta/nota/matéria;
6. recarregar;
7. logout/login;
8. abrir em outro navegador;
9. confirmar persistência;
10. simular duas abas para validar o `409 Conflict`.

## Tutorial guiado 3.1

Validações executadas nesta atualização:

- `php -l` em todos os arquivos PHP do projeto: aprovado.
- `node --check` no JavaScript completo de `NolvyaOne.server.html`: aprovado.
- `node --check` no JavaScript completo de `NolvyaOne.source.html`: aprovado.
- Verificação estática de endpoint CSRF para preferências do tutorial: aprovado.
- Verificação de persistência por `(user_id, workspace_id, page_key)`: aprovada.
- Verificação de fallback local quando o endpoint não está disponível: presente.
- Verificação de tour dedicado por rota e fallback para rotas futuras: presente.
- Verificação de ajuda manual `? Guia`: presente.
- Verificação de explicações automáticas em botões dinâmicos via MutationObserver: presente.

Observação: o ambiente de execução usado para empacotar esta versão bloqueia páginas locais no Chromium por política organizacional. Por isso, o teste visual automatizado completo do overlay deve ser repetido no staging/HostGator após aplicar a migration SQL. As validações sintáticas e estruturais foram concluídas sem erros.
