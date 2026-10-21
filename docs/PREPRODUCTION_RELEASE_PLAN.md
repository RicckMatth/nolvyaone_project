# Etapa 6 — gates de qualidade e integracao

## O que este PR acrescenta
O workflow `preproduction-checks.yml` roda em PRs para master e push na master, sem deploy:
- Estrutura e bloqueio de arquivos privados versionados.
- Sintaxe PHP 8.3 em app/public/tests/bin/scripts.
- Testes PHP existentes de schema, seguranca, projecao e, quando integrado, teste de campos SVG.
- Sintaxe dos scripts JavaScript inline no HTML principal (sem executar codigo de navegador).

## Estado das correcoes anteriores
Os PRs #1 a #5 foram criados em branches independentes baseadas em master. **Nao basta fazer merge do PR #6 para ter as correcoes anteriores.** Antes do deploy, integrar e resolver os conflitos dos PRs, sobretudo `resources/NolvyaOne.server.html` e `app/WorkspaceValidator.php`.

## Sequencia de liberacao recomendada
1. Validar individualmente PRs #1 a #5 e corrigir falhas apontadas pelo CI.
2. Criar branch de integracao a partir de master e aplicar todas as alteracoes, resolvendo conflitos manualmente.
3. Rodar o CI completo sobre a branch integrada e executar testes reais de login, cadastro, importacao, reset, salvamento offline, conflito 409, SVG, ditado e mobile.
4. Testar em staging com base de dados isolada e usuarios de teste, sem sobrescrever dados de producao.
5. Rotacionar credenciais expostas e revisar .env real antes de publicar.
6. Fazer backup completo de arquivos e banco; documentar rollback; so entao publicar com autorizacao explicita.

## Limites do CI
- Sintaxe JavaScript nao e teste de comportamento.
- Testes PHP unitarios nao substituem integracao MySQL ou HTTP.
- A checagem de segredos por nome de arquivo nao detecta credenciais embutidas em outros arquivos; executar varredura especializada antes do deploy.
- Testes de navegador e dispositivos moveis permanecem pendentes.
- Este PR **nao integra** os PRs anteriores e **nao publica** nada na HostGator.
