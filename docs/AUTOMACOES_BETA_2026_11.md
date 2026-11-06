# Automações Beta — Nolvya One + Pacific Automate

## Entrega

A aba **Automações Beta** aparece na navegação Nolvya na rota #/automations, sem alterar os dados do workspace. Há quatro seções:

- Explorar: biblioteca comunitária de scripts aprovados, com download do arquivo .user.js.
- Minhas automações: rascunhos, envios pendentes, aprovados ou rejeitados com parecer.
- Editor manual: título, descrição, domínio @match e JavaScript, até 100 KB. O cabeçalho UserScript é construído no servidor.
- Moderação: acesso exclusivo de administradores autorizados pela configuração do servidor, com leitura do código integral e decisão de aprovar ou rejeitar.

O pacote da extensão no GitHub ainda usa o nome Pacific Monkey, anterior a Pacific Automate. O botão da interface aponta para o ZIP do repositório real.

**Nunca executar scripts da comunidade dentro do Nolvya.** O download não instala nem autoriza automaticamente uma extensão Chrome; cada pessoa precisa importar o arquivo na extensão, ativar a opção "Permitir scripts do usuário" e consentir com as permissões do domínio.

## Fluxo e segurança

1. Um rascunho é privado e acessível ao autor e administradores.
2. Ao enviar, passa a status pending e entra na fila de moderação.
3. Somente aprovação administrativa faz o script aparecer na biblioteca pública para usuários autenticados.
4. A rejeição registra parecer e permite editar e reenviar.
5. Alterar um script já aprovado retira a publicação, cria nova revisão e exige nova análise.
6. O próprio autor não pode aprovar seu envio mesmo que seja administrador.

A API usa login de sessão e CSRF; controla acesso no servidor, valida o domínio, limita tamanho do JavaScript e usa travas transacionais na moderação. As decisões ficam em uma tabela de histórico. Aprovação humana não representa garantia de segurança do código; revise quaisquer chamadas de rede e acesso a dados antes de publicar.

## Instalação em produção: ações obrigatórias

**A pipeline HostGator não executa SQL e preserva o .env.** A atualização de código só terá a biblioteca funcional depois dos dois passos abaixo.

1. Faça backup do MySQL de produção e, no phpMyAdmin, execute o SQL aditivo em database/upgrade_2026_11_automations.sql. Ele cria as tabelas community_automations e community_automation_reviews sem alterar tabelas antigas.
2. No arquivo .env real, mantido fora do public_html, configure AUTOMATIONS_ADMIN_EMAILS com o e-mail da conta de administrador Nolvya. Aceita várias contas separadas por vírgulas. Sem configuração, não há permissões de moderação por padrão.
3. Publique na branch master e acompanhe os workflows de CI e deploy; a publicação automática só roda após os testes.
4. Verifique a rota #/automations, crie um rascunho, envie, aprove usando outra conta administrativa e confirme sua presença no catálogo.
5. Importe o .user.js gerado no Pacific Automate, teste apenas com sites autorizados e confirme Chrome 138+.

Se o banco ainda não foi preparado, a API devolve HTTP 503 MIGRATION_REQUIRED com orientação, sem iniciar DDL em requisições web.

## Testes

- php tests/AutomationLibraryTest.php
- php tests/AutomationLibraryMysqlTest.php (com MySQL de teste e schema importado)
- node tests/automations_contract.test.cjs
- node --check public/assets/automations.js
- CI existente: regressão de autenticação, proteção do workspace, frontend e deploy.

## O que fica para a próxima etapa

Instalação por códigos de convite já integrados ao backend do Pacific Automate, sincronização direta com a extensão, análise estática de scripts, avaliações e comentários da comunidade, histórico completo de versões e categorias.
