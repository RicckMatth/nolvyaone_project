# Deploy na HostGator / cPanel

## Estrutura recomendada

```text
/home/SEU_USUARIO/nolvya-app/
  app/
  config/
  database/
  resources/
  storage/
  .env

/home/SEU_USUARIO/public_html/
  index.php
  login.php
  register.php
  logout.php
  api/
  assets/
  .htaccess
```

Certifique-se de configurar a versão do PHP para 8.2 ou superior no cPanel (na opção "MultiPHP Manager" ou similar).

O ideal é configurar o DocumentRoot do domínio para `nolvya-app/public`. Se isso não estiver disponível no seu plano, mantenha o core do projeto fora de `public_html` e copie **somente** `public/` para `public_html`.

### Se copiar `public/` para `public_html`

Os arquivos desta entrega usam `dirname(__DIR__)` pressupondo que `public/` está dentro do projeto. Ao separar as pastas, altere o `require_once` para o caminho absoluto do core, por exemplo:

```php
require_once '/home/SEU_USUARIO/nolvya-app/app/bootstrap.php';
```

Faça o mesmo em `index.php`, `login.php`, `register.php`, `logout.php` e `api/*.php`.

## Banco

1. Acesse **cPanel** → **MySQL Databases**.
2. Crie o banco de dados. O cPanel geralmente adiciona um prefixo (ex: `seuusuario_nolvya`). Copie exatamente o nome final.
3. Crie o usuário (ex: `seuusuario_dbuser`).
4. Adicione o usuário ao banco de dados recém-criado, selecionando **ALL PRIVILEGES**.
5. Acesse **phpMyAdmin** → selecione o banco criado e importe `database/schema.sql`.

## `.env`

Copie `.env.example` para `.env` e configure:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://seudominio.com.br
SESSION_SECURE_COOKIE=true
AUTH_TEST_BYPASS=false
DB_HOST=localhost # Use o host fornecido pelo painel (pode não ser localhost)
DB_PORT=3306
DB_DATABASE=seuusuario_nolvya
DB_USERNAME=seuusuario_dbuser
DB_PASSWORD=senha-forte
DB_CHARSET=utf8mb4
MAX_WORKSPACE_BYTES=8388608
```

> [!NOTE]
> `MAX_WORKSPACE_BYTES` não deve superar o limite configurado em `max_allowed_packet` no MySQL ou `memory_limit`/tamanho de requisição do PHP. O valor de 8388608 (~8MB) é tipicamente seguro, mas pode ser ajustado se o host permitir limites maiores.

Nunca coloque `.env` dentro de `public_html`. Em `production`, o runtime forçará o `display_errors` para off, exigirá cookie seguro e o `bin/check.php` falhará caso a configuração não esteja rigorosamente segura.

## Produção Checklist

Antes de disponibilizar para acesso real, confirme os seguintes itens em seu ambiente:
- [ ] PHP >= 8.2
- [ ] `APP_ENV=production`
- [ ] `APP_DEBUG=false` (verificado ativamente pelo `bin/check.php`)
- [ ] `AUTH_TEST_BYPASS=false`
- [ ] `SESSION_SECURE_COOKIE=true` (obrigatório em produção)
- [ ] `APP_URL` com protocolo `https://` (obrigatório em produção)
- [ ] HTTPS ativo no servidor
- [ ] PDO MySQL ativo
- [ ] schema importado
- [ ] Banco de dados conectado corretamente
- [ ] php bin/check.php retorna PASS
- [ ] exit code do check = 0

## Permissões

- arquivos: normalmente 644
- diretórios: normalmente 755
- nunca use 777 como solução padrão

## Verificando o ambiente

Se você possui acesso SSH, pode executar o script de diagnóstico antes de acessar via web:

```bash
php bin/check.php
```

Exemplo de saída esperada (sem falhas):
```text
php: 8.3.x
pdo: true
pdo_mysql: true
openssl: true
mbstring: true
json: true
session: true
database: true
driver: mysql
server_version: 8.0.x
charset: utf8mb4
timezone: +00:00
tables: true
```

## Smoke test

1. `/register.php`
2. criar conta
3. onboarding
4. criar projeto
5. criar tarefa
6. criar conta a pagar
7. F5
8. logout/login
9. confirmar que os dados permanecem
10. testar em segundo navegador

## Backup

Antes de atualizar: exporte o banco pelo phpMyAdmin/cPanel e mantenha uma cópia do projeto e `.env` em local seguro fora do servidor.


## Atualização: tutoriais guiados

Se o banco já existia antes desta versão, importe `database/upgrade_2026_10_tutorials.sql` pelo phpMyAdmin ou cliente MySQL. Instalações novas que usam `database/schema.sql` já recebem a tabela automaticamente.

## Atualização: Phase 08 - Transactional Domain Projection

Para atualizar instalações para a Phase 08, a execução do banco depende do estado do seu ambiente:

**CASO A — Phase08 nunca instalada:**
Se o seu ambiente ainda NÃO possui as tabelas da Phase 08 (`entities`, `relationships`, `workspace_domain_projection`), importe **APENAS** o script SQL principal ANTES de publicar o código novo:
`database/upgrade_2026_10_domain_projection.sql`
(NÃO execute o script R1).

**CASO B — Phase08 original já instalada:**
Se você já aplicou o script inicial da Phase 08 em uma versão anterior, importe **APENAS** o script de revisão corretiva:
`database/upgrade_2026_10_domain_projection_r1.sql`

Após atualizar o banco (Caso A ou B):
1. Faça o deploy do código PHP.
2. Acesse via SSH (se disponível) ou execute o script de backfill no ambiente:
   - Primeiro execute o modo Dry Run para inspecionar o plano: `php bin/backfill_domain_projection.php`
   - Se tudo estiver correto, aplique a projeção: `php bin/backfill_domain_projection.php --apply`
3. Verifique a integridade usando `php bin/check.php`.
