# Nolvya One — PHP/MySQL para HostGator


Editor nolvya https://vscode.dev/github/RicckMatth/nolvyaone_project?utm_source=chatgpt.com&vscode-lang=pt-br

Esta versão preserva o frontend interativo da Nolvya (Core, constelações, Flow Canvas, Time Machine, Simulation, Contas, Estudos, Radar etc.) e move **autenticação e persistência do workspace para PHP + MySQL**.

## O que mudou

- Login e cadastro reais com `password_hash()` / `password_verify()`.
- Sessões PHP seguras, regeneração de sessão e CSRF.
- Isolamento por usuário/workspace.
- Estado principal salvo no MySQL, não no `localStorage`.
- Versionamento otimista para reduzir sobrescritas entre abas/dispositivos.
- Snapshots de servidor periódicos.
- Rate limiting básico de login.
- Headers de segurança e CSP.
- Auditoria de login/logout/cadastro.
- O frontend continua usando JavaScript para gráficos, drag/pan/zoom, Flow e Simulation.

## Requisitos

- PHP 8.2+ (recomendado 8.3+)
- `pdo_mysql`, `mbstring`, `openssl`, `json`
- MySQL 8 / MariaDB compatível
- HTTPS em produção

## Instalação rápida

1. Crie banco e usuário MySQL no cPanel.
2. Importe `database/schema.sql` no phpMyAdmin.
3. Copie `.env.example` para `.env` e preencha o banco.
4. Deixe a pasta do projeto fora de `public_html` sempre que possível.
5. Exponha apenas o conteúdo de `public/` no domínio.
6. Se a HostGator não permitir alterar DocumentRoot, copie o conteúdo de `public/` para `public_html` e ajuste os caminhos `dirname(__DIR__)` dos entrypoints conforme `DEPLOYMENT_HOSTGATOR.md`.
7. Confirme HTTPS.
8. Abra `/register.php` e crie o primeiro usuário.

## Observação arquitetural

Para preservar 100% das funcionalidades do HTML atual sem introduzir centenas de regressões em um único salto, esta migração usa um **workspace state persistido no servidor**. O MySQL é a fonte de verdade, mas o payload do workspace continua compatível com o modelo atual da Nolvya.

Isso permite hospedar e testar agora com autenticação e persistência reais. A normalização de cada módulo em tabelas próprias pode ser feita progressivamente depois, sem quebrar a interface.


## Tutorial guiado por página

A interface inclui um guia contextual que aparece automaticamente na primeira visita a cada página. Cada página mantém sua própria preferência **“Não mostrar novamente nesta página”**. A preferência é salva por usuário + workspace no MySQL e não desativa os tutoriais das demais páginas. O botão **? Guia** permite reabrir manualmente o tutorial a qualquer momento.

Em instalações existentes, execute `database/upgrade_2026_10_tutorials.sql` antes de publicar esta versão.
