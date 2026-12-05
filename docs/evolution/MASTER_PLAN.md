# Nolvya One — evolução do produto

Tipo: software de produtividade pessoal e profissional.
Base inspecionada: master, commit 87e2b14c20b9948784e1ff82170300b4905092b6, 04/12/2026.
Estado: auditoria inicial de código e primeira correção de integridade. NÃO representa aprovação de produção nem auditoria funcional completa.

## Arquitetura observada

| Camada | Implementação atual | Cuidados |
|---|---|---|
| Entrada | public/index.php, Auth.php, Team.php, resources/app-shell.html | Bootstrap __NEXT_BOOTSTRAP__, sessão PHP e nonce CSP |
| Estado pessoal/documentos | State.php, Team.php, api/state.php | user_states.payload, schema 1, versionamento por conta |
| Concorrência | saveVisibleState, transação e SELECT FOR UPDATE | Versão própria + shareVersions por espaço; não substituir pelo contrato legado |
| Compartilhamento | team_workspaces, team_members | owner/manager/reader; roles novamente consultadas no servidor |
| Renderização | app.js e nolvya-life.js | innerHTML, eventos delegados e evento nolvya:render; dois renderizadores disputam #view |
| Navegação | data-view, NolvyaBridge, atalhos globais | Ctrl+K possui handlers no app.js e nolvya-life.js; load redireciona home para routine |
| Domínios pessoais | personal.tasks/projects/notes/goals/transactions/reminders | allowlist PHP: campos novos precisam de contrato explícito |
| Ferramentas corporativas | enterprise.js, helpdesk.js, schedules.js, quality.js, operations.js, workspace-content.js | APIs e persistência próprias; não confundir com personal.projects |
| Arquivos | api/tool-files.php e ToolFiles.php | Upload, download, backup, quota, exclusão e propriedade |
| Segurança | Bootstrap.php, Auth.php, api/state.php | CSRF, prepared statements, cookie HttpOnly/SameSite, limite de payload, autenticação |
| Estilos | app.css → módulos → enterprise-polish.css → nolvya-taste.css → nolvya-life.css | Cascata com !important e valores fixos; tema escuro precisa auditoria visual |
| Legado | NolvyaOne.source/server.html, WorkspaceRepository/Validator e api/save.php | Parte dos testes/documentação pertence ao fluxo anterior; manter até rastrear consumidores |
| Distribuição | workflows de pré-produção, preparação e FTPS | Deploy exige push na master; nenhuma alteração de produção nesta etapa |

Sem package.json na base analisada: frontend servido diretamente, sem build Node obrigatório em produção. WASM e bibliotecas locais em public/tools devem permanecer intactos. A leitura do código não comprova funcionamento de todos os motores.

## Achados e prioridade

| Prioridade | Evidência | Ação |
|---|---|---|
| P0 | app.js usa seed() quando bootstrap inválido | Bloquear edição e gravação; correção inicial nesta branch |
| P0 | Resposta 403 substitui todo o estado local via GET | Preservar rascunho; correção inicial nesta branch |
| P1 | nolvya-life.js sobrescreve createdAt na edição | Preservar timestamp original; corrigido no formulário |
| P1 | Toast de sucesso é emitido antes do POST | Texto de pendência + confirmação no indicador; corrigido |
| P1 | beforeunload ignora requisição em andamento | Incluir remoteSaving; corrigido |
| P1 | validatePersonalData transforma tipo inválido em coleção vazia | Rejeitar tipos inválidos; manter null legado |
| P1 | Datas são apenas strings limitadas, números usam cast/clamp | Validação de calendário, horário, finitude e valores; pendente |
| P1 | Exclusões filtram arrays e não têm lixeira | Tombstones, restauração e retenção; pendente |
| P1 | Rascunho remoto só existe na memória da aba | Recuperação persistente isolada por usuário; pendente |
| P1 | Contratos de bootstrap e conteúdo não têm validação profunda equivalente ao PHP | Validar referências, ciclos, tipos e limites sem normalizar destrutivamente; pendente |
| P2 | Busca promete vários tipos mas usa filtro compartilhado | Índice de busca local por entidade, agrupamento e navegação; pendente |
| P2 | Dois handlers Ctrl+K; múltiplos renderizadores | Registro único de rotas e comandos; pendente |
| P2 | Loader Matrix aparece em toda navegação com temporização artificial | Vincular à operação real, manter visual e reduced-motion; pendente |
| P2 | Gráfico financeiro calcula meses com setMonth sobre o dia atual | Fixar dia 1 e testar viradas mensais/fuso; pendente |
| P2 | CSS oculta controles antigos com !important | Reintroduzir acesso explícito às funcionalidades preservadas antes de simplificar estilos |

O backend ainda aceita timestamps fornecidos pelo cliente. A correção de createdAt é do formulário; a garantia imutável no servidor exige comparação com o estado persistido sob lock, inclusive nos espaços compartilhados.

## Sequência de branches e critérios de conclusão

Cada linha é uma etapa própria. Criar a partir da base aprovada, ou declarar dependência explícita entre PRs. Não fazer merge/deploy automaticamente.

| Branch planejada | Entrega | Condição de conclusão |
|---|---|---|
| evolution/01-state-integrity | Bloqueio inicial, confirmação real, preservação em rejeições, testes | Contratos JS/PHP e navegador aprovados; branch atual ainda em revisão |
| evolution/02-data-contracts | Datas reais, números finitos, timestamps no servidor, referências válidas, versões de schema | Round-trip de cada campo e migração de fixtures antigas sem perda |
| evolution/03-recovery-trash | Rascunhos por usuário, exportação, comparação de conflitos, lixeira | Duas sessões, offline, recarga, logout/troca de usuário e restauração |
| evolution/04-design-system | Tokens claros/escuros e componentes compartilhados | Contraste, teclado, responsividade e ausência de regressão nas abas |
| evolution/05-navigation | Rotas unificadas, busca, comandos, menus e loaders | Uma ação por clique/atalho; histórico e foco previsíveis |
| evolution/06-overview | Visão geral com agenda, pendências e indicadores reais | Indicadores reconciliados com entidades e filtros |
| evolution/07-routine | Rotina com inbox, dia/semana, subtarefas e recorrência | Datas/fusos, séries e conclusão testados |
| evolution/08-projects | Projetos com tarefas, etapas, marcos e documentos | Relacionamentos estáveis e nenhuma exclusão em cascata implícita |
| evolution/09-notes | Anotações com organização, links e histórico | Edição, busca, sanitização, restauração e exportação |
| evolution/10-goals | Objetivos com marcos e histórico de progresso | Cálculo reproduzível, metas zero e conclusão reversível |
| evolution/11-finance | Contas, categorias, orçamento, filtros e conciliação | Totais exatos, transferências neutras, importação idempotente |
| evolution/12-reminders | Lembretes recorrentes, adiar, concluir e histórico | Não prometer alerta com navegador fechado sem infraestrutura real |
| evolution/13-tools | Catálogo e inicialização sob demanda dos motores | Abrir/salvar/exportar cada ferramenta e verificar permissões |
| evolution/14-workspaces | Documentos, equipes, galáxias e módulos corporativos | Matriz owner/manager/reader e isolamento real no banco |
| evolution/15-release | Regressão completa, documentação e pacote | Aprovação explícita antes da master/produção |

## Especificação por aba

### Visão geral
Diagnóstico: componentes agregam tarefas, projetos, metas e lembretes; há saudação/fallback fixos e redirecionamento para rotina no load. Evolução: intervalo temporal explícito, prioridades do dia, agenda cronológica, projetos recentes e metas selecionadas. Cada indicador abre a lista correspondente já filtrada. Estado vazio orienta criação; nenhum gráfico com valores inventados. Preferências de widgets por usuário no contrato validado.

### Minha rotina
Preservar vistas e filtros existentes, captura rápida, timer e vínculos de projeto. Acrescentar inbox, subtarefas, estimativa/duração real, ordenação, recorrência e reagendamento com desfazer. Histórico de conclusão alimenta hábitos: não inferir execução pela dueDate. Semântica local YYYY-MM-DD para dias e instantes UTC para auditoria. Séries recorrentes exigem entidade própria e exceções, com edição desta ocorrência ou futuras.

### Projetos
Preservar grade/quadro/lista, filtros e duplicação com tarefas. Acrescentar marcos, seções, checklist, links de documentos, arquivamento reversível e visão de carga. Separar IDs de personal.projects dos projetos de documentação. Progresso calculado por tarefas; projetos sem tarefas não devem parecer concluídos. Duplicação define explicitamente quais vínculos e datas copiar.

### Anotações
Diagnóstico: título, conteúdo simples e fixação. Evolução: lista e painel de edição, etiquetas, pastas, busca, backlinks, anexos autorizados e histórico. Rich text somente com sanitização convergente frontend/backend. Autosave identifica edição local, envio, confirmação e erro; manter edição aberta em falhas. Nenhuma perda de createdAt ou conteúdo ao trocar de nota.

### Objetivos
Diagnóstico: meta, progresso, unidade e tipo. Evolução: marcos, registros datados de progresso, frequência de hábitos, vínculos com projetos e lançamentos, arquivamento e visualização temporal. Agregação financeira opt-in com prevenção de dupla contagem. Metas zero e progressos acima da meta recebem tratamento explícito; editar histórico recalcula totais.

### Finanças
Diagnóstico: lançamentos simples e totais globais. Evolução em subetapas: primeiro filtros por período/categoria/tipo e tabela acessível; depois contas, transferências, orçamento, recorrências, importação/exportação. Valores em centavos inteiros ou DECIMAL no servidor; não depender de ponto flutuante para saldos. Contrato inclui currency, accountId e transferPairId, com migração aditiva. CSV exige prévia, normalização de decimal brasileiro, validação e deduplicação. Gráficos refletem exatamente o mesmo conjunto da tabela.

### Lembretes
Preservar criação e avanço de repetição existentes. Evolução: agenda, atrasados, adiar, repetição personalizada e histórico de ocorrências. Separar visualização de recorrência de criação de ocorrências para não duplicar lembretes a cada render. Alertas de navegador apenas após permissão e com limites claramente apresentados. Testar fevereiro, dia 31, ano bissexto e mudança de fuso.

### Ferramentas e módulos preservados
Catalogar cada ferramenta em public/tools e seu contrato de arquivos antes de remodelar o catálogo. Manter PDF, planilhas, desenho, web builder, OCR e motores WASM. Carregar recursos pesados só ao abrir a ferramenta; ações reais de upload/download/backup/quota. Documentar isolamento de iframe e mensagens postMessage. Testar câmera no contexto real de headers/Permissions-Policy sem relaxar a política global.

Documentos, galáxias, equipe, helpdesk, escalas, qualidade e operações precisam de inventário de rotas acessíveis. Seu código não deve ser removido por estar oculto na navegação atual. A documentação legada não comprova que uma funcionalidade esteja conectada ao shell atual.

## Design system proposto

Identidade: branco/preto/cinza com verde pontual; SVG coerente e fonte local/system-ui. Aplicar tokens sem apagar CSS legado em bloco. Implementar cores de superfície/texto/borda/foco e semânticas com pares claro/escuro; escala de espaçamento 4/8/12/16/24/32; densidade confortável/compacta; raios e elevações limitados; duração 120/180/240ms com reduced-motion. Breakpoints documentados e reutilizados nas media queries (custom properties CSS não substituem nativamente breakpoints).

Componentes: botão, campo, select/combobox, calendário, tabela, filtros, menu contextual, tooltip, modal, drawer, toast, tabs, command palette e estados vazio/erro/sincronização. Cada componente define teclado, foco, nome acessível, loading real e erro. Modais restauram foco, contêm Tab e fecham por Escape. Tabelas podem rolar dentro de contêiner rotulado; a página não deve ter overflow horizontal.

Taste Skill foi lida como referência; suas regras de landing page cedem às exigências deste produto denso. Mobbin e Transitions UI não foram consultados nesta etapa. Nenhuma reformulação visual é declarada concluída.

## Migração e segurança

Nenhuma migração necessária na primeira correção. Nas seguintes, numerar migrações aditivas, aceitar registros antigos, validar campos novos no PHP e testar round-trip. Nunca executar database/migration_reset_to_next_preserve_logins.sql como etapa de evolução: contém reset. Validar rollback lógico e backup/restauração em banco descartável. Não tocar credenciais, CSP ou CSRF para contornar falhas.

user_states é um agregado por usuário. Separar domínios em tabelas só após definir fronteiras transacionais e compatibilidade. Manter personal privado ao proprietário; testes precisam comprovar que ele não aparece no slice compartilhado. A ordem de locks para múltiplos proprietários merece teste de deadlock/retry antes de ampliar colaboração.

## Critério de aceite por entrega

Registrar diagnóstico, alterações, funcionalidades, arquivos, migrações, testes e pendências. Executar unitários, integração PHP/MySQL e navegador com usuários descartáveis. Exercitar 360, 390, 768, 1024, 1366, 1920 e 2560; console, teclado, Escape, foco, overflow, recarga, duas sessões, leitura/escrita negada, valores inválidos, datas, vazio, offline e regressão de ferramentas. API simulada testa comportamento do cliente; não substitui integração real nem prova autorização.
