# Etapa 1 — proteção de segredos e configuração de produção

Este conjunto de mudanças é **preventivo**. Não troca senhas automaticamente, não altera o banco e não publica arquivos no servidor.

## Ações obrigatórias no HostGator / GitHub

1. **Rotacione a senha do usuário MySQL da Nolvya** no cPanel e atualize `DB_PASSWORD` no arquivo `.env` real do servidor. Não altere o banco de outros projetos.
2. **Rotacione a senha do usuário FTP de produção** e atualize `FTP_PROD_PASSWORD` em GitHub Actions Secrets. Considere revogar contas FTP antigas que não são mais necessárias.
3. **Revogue e gere novamente qualquer segredo OAuth exposto**, mesmo que o login Google ainda não esteja habilitado. Guarde novos segredos apenas em um gerenciador de segredos ou no servidor, nunca em commits, issues, screenshots ou logs.
4. Mantenha `.env` em `/home1/jhon2888/nolvyaone.com.br/.env`, e o document root em `/home1/jhon2888/nolvyaone.com.br/public`. Não coloque `.env` dentro de `public/`.
5. No `.env` real, confira `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://nolvyaone.com.br`, `SESSION_SECURE_COOKIE=true`, `AUTH_TEST_BYPASS=false` e `AUTH_TEST_USER_ID=`.
6. Defina `ALLOW_REGISTRATION=false` se o cadastro público não for necessário. **Atenção:** o exemplo agora vem desativado; quem precisar de cadastro público deve habilitá-lo conscientemente no arquivo real.
7. Se houver acesso SSH/Terminal no cPanel, rode `php scripts/check-production-config.php` a partir da raiz do projeto. O script é somente leitura e nunca imprime credenciais.
8. Após publicação, verifique que solicitações a `/.env`, `/.git/config`, `/composer.json` e arquivos de backup não retornam conteúdo sensível. Respostas 403 ou 404 são aceitáveis. Não teste arquivos inexistentes presumindo que a regra está instalada.
9. Confira que o domínio usa HTTPS com certificado válido. Faça backup antes de qualquer alteração em produção.

## Limites das proteções

- O `.gitignore` evita inclusões acidentais **novas**; não apaga segredos de commits antigos. Se alguma credencial já foi versionada, trate-a como comprometida e rotacione-a.
- As regras em `public/.htaccess` só funcionam em servidores Apache/LiteSpeed que respeitem `.htaccess`. A proteção principal é manter arquivos sensíveis **fora do document root**.
- O verificador CLI não acessa a internet, não testa o banco, não valida a permissão de escrita do FTP e não garante ausência de vazamentos históricos.
- Evite executar deploy de produção antes de concluir a rotação de credenciais e validar o ambiente.

## Verificação de mudanças

Compare a branch `security/hardening-config-production-20261019` com `master` e revise os quatro arquivos alterados/adicionados antes de integrar. Nenhuma senha foi inserida no repositório.
