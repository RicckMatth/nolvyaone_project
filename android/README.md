# Nolvya One Android 2.0

Cliente Android nativo em Java. Nenhuma tela usa WebView, HTML ou JavaScript remoto.

## Funcionalidades

- Login e logout por HTTPS JSON com a conta existente.
- Sessão cifrada com Android Keystore; senhas não são persistidas.
- Início com tarefas e contas reais do workspace.
- Criar e editar tarefas, projetos, contas, objetivos e ideias.
- Concluir/reabrir tarefas e marcar/desmarcar contas pagas.
- Consulta nativa de documentos, pessoas, decisões, agenda, arquivos, atividade e constelações.
- Uma única navegação inferior com ícones desenhados no Android.
- O salvamento usa o controle de versão existente: um conflito retorna erro e não sobrescreve outra sessão.

## API

GET /api/mobile.php retorna sessão e workspace, ou authenticated=false com token CSRF.
POST /api/mobile.php autentica com email, password e csrf; action=logout encerra a sessão.
POST /api/save.php mantém o contrato existente de state, version e csrf.

A API mobile.php precisa estar publicada antes de usar o aplicativo. Dados avançados não editados pelo cliente são preservados no documento do workspace.

## Limites desta versão

O editor rico de documentos, visualização gráfica de constelações, planilhas, simulação e editor de automações ainda não possuem edição nativa. Esta versão não promete equivalência completa com todos os módulos web. Não implementa notificações agendadas nem edição offline.

## Compilação e verificação

Actions: Build Nolvya One Android APK. O artefato debug contém o instalador.
Native mobile smoke verifica a API pública, rejeição de CSRF inválido e abertura do login em emulador Android 14 sem WebView. Não faz login com contas reais nem altera dados de produção.

APK de desenvolvimento; assinatura de distribuição persistente deve ser configurada antes de distribuir atualizações em larga escala.
