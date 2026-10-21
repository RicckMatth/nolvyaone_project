# Nolvya One — entrega única de pré-produção para HostGator (2026-10-19)

## O que está unificado
PR #7 (branch `integration/preproduction-20261019`) contém os PRs #1–6, ajustes posteriores, proteção de salvamento, validação, segurança, snapshots, recuperação e testes CI/MySQL/HTTP. Os PRs #1–6 não devem ser mesclados separadamente.

O workflow `preproduction-checks.yml` executa verificações automáticas, MySQL 8, HTTP, concorrência entre dois salvamentos e entre salvamento/restauração, e **somente se tudo passar** gera um artefato `nolvya-release-<SHA>` com:
- `nolvya-release.tar.gz`: diretórios `app/`, `public/`, `resources/`, `database/`, `scripts/` e `.env.example`.
- `SHA256SUMS.txt` e `COMMIT.txt`.

O pacote contém `public/.htaccess`, mas **não** contém `.env`, segredos ou backup do servidor. O workflow não publica em produção.

## Bloqueios obrigatórios de produção — nunca marcar sem evidência
- [ ] GitHub Actions verde **no último commit do PR #7** e artefato disponível.
- [ ] Testar em staging com configurações próprias: login, cadastro (se habilitado), salvar, conflitos 409, offline/retry, importação, reset, snapshots/restauração, logout, navegadores desktop e mobile.
- [ ] Confirmar que o banco-alvo é exclusivamente `jhon2888_nolvya`, nunca `jhon2888_pandemonium`; verificar colunas e tabelas no MySQL **antes de alterar**.
- [ ] Obter e conferir backup restaurável dos arquivos do site **e** dump do banco `jhon2888_nolvya` (com hora e local armazenado fora do docroot).
- [ ] Rotacionar credenciais anteriormente expostas: MySQL, FTP, OAuth; atualizar `.env` e secrets sem colocá-los no repositório.
- [ ] Confirmar que o document root é `/home1/jhon2888/nolvyaone.com.br/public` e que `.env` está em `/home1/jhon2888/nolvyaone.com.br/.env`.
- [ ] Confirmar possibilidade de rollback e acesso ao cPanel durante/depois da implantação.

## Sequência manual da publicação (somente após concluir os itens acima)
1. No GitHub Actions do PR #7, baixar o artefato **do último run verde**. Conferir SHA-256 de `nolvya-release.tar.gz` usando `SHA256SUMS.txt` e confirmar `COMMIT.txt`.
2. No cPanel **File Manager**, criar um diretório de backup privado fora de `public/` e copiar os arquivos atuais do site. No phpMyAdmin, exportar `jhon2888_nolvya` completo; validar que os arquivos do backup existem antes de prosseguir.
3. No phpMyAdmin, selecionar **apenas** `jhon2888_nolvya`; conferir se o esquema existente tem `auth_attempts`, `workspace_server_snapshots`, `workspace_states` e tabelas de projeção. Só após validação, aplicar migrações faltantes do `database/schema.sql` com revisão e backup (o esquema é declarativo `CREATE TABLE IF NOT EXISTS`, **não** garante migração de tabelas antigas).
4. Extrair o `.tar.gz` na raiz `/home1/jhon2888/nolvyaone.com.br/` sem excluir `.env` já existente nem apagar uploads/dados dinâmicos. **Nunca** extrair a pasta raiz inteira dentro de `public/`; isso deixaria `app/` e `database/` expostos.
5. Manter `.env` na raiz do projeto, fora do docroot, com `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://nolvyaone.com.br`, `SESSION_SECURE_COOKIE=true`, `AUTH_TEST_BYPASS=false`. Checar configurações de banco e permissões de arquivos sem exibir segredos. Se houver Terminal no cPanel, executar `php scripts/check-production-config.php` na raiz.
6. Validar `https://nolvyaone.com.br`: HTTPS, login, criação/atualização de dados, recarga e persistência, conflito de duas abas, export/import, restauração, mobile, erros 401/403 e logs. Se qualquer teste crítico falhar, interromper e restaurar backup dos arquivos e do banco.
7. Registrar SHA implantado, horário, backup correspondente e resultado dos testes de fumaça.

## Rollback de emergência
1. Suspender operações de escrita enquanto executa a reversão, se possível, e confirmar que existe backup íntegro do banco e dos arquivos anteriores.
2. Restaurar **em conjunto** os arquivos anteriores e o dump `jhon2888_nolvya`, preservando `.env` apropriado e conferindo o document root.
3. Validar login, leitura/escrita, integridade do banco e logs. NÃO executar restauração parcial do banco sem analisar novas escritas desde o backup — pode haver perda de alterações legítimas.
4. Se não houver backup restaurável, **não** publicar nem improvisar rollback sobre dados reais.

## Limites e pendências
CI automatiza sintaxe, regras estáticas, PHP/MySQL, HTTP e corridas; não comprova funcionalidade no navegador, cPanel real, serviço FTP, credenciais, migração contra base de produção, funcionamento de e-mail/OAuth ou backup. A publicação é **manual e separada** do merge de PR; não assumir que `git merge` atualiza a HostGator.
