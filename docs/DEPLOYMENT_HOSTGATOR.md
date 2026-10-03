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

O ideal é configurar o DocumentRoot do domínio para `nolvya-app/public`. Se isso não estiver disponível no seu plano, mantenha o core do projeto fora de `public_html` e copie **somente** `public/` para `public_html`.

### Se copiar `public/` para `public_html`

Os arquivos desta entrega usam `dirname(__DIR__)` pressupondo que `public/` está dentro do projeto. Ao separar as pastas, altere o `require_once` para o caminho absoluto do core, por exemplo:

```php
require_once '/home/SEU_USUARIO/nolvya-app/app/bootstrap.php';
```

Faça o mesmo em `index.php`, `login.php`, `register.php`, `logout.php` e `api/*.php`.

## Banco

1. cPanel → MySQL Databases.
2. Crie banco.
3. Crie usuário.
4. Adicione o usuário ao banco com ALL PRIVILEGES.
5. phpMyAdmin → importe `database/schema.sql`.

## `.env`

Copie `.env.example` para `.env` e configure:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://seudominio.com.br
SESSION_SECURE_COOKIE=true
DB_HOST=localhost
DB_DATABASE=...
DB_USERNAME=...
DB_PASSWORD=...
```

Nunca coloque `.env` dentro de `public_html`.

## Permissões

- arquivos: normalmente 644
- diretórios: normalmente 755
- nunca use 777 como solução padrão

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
