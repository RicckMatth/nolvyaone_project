# Modernização incremental — 22/10/2026

Base confirmada: `993aa5f0bce829a9f00f1cec93c12f4f1102909a`, master. Branch: `development/modernization-20261022`. Nenhuma operação de produção ou migração remota foi executada.

## Escopo implementado nesta entrega

- Validação da origem do pacote de produção: repositório, workflow, evento, master e SHA atual. Conferência de COMMIT.txt e revalidação de master antes do upload. Despacho manual só na master.
- Rascunhos de workspace isolados por usuário, workspace e instância de página. Uma aba não remove o rascunho de outra. Recuperação por exportação explícita de um pacote contendo os rascunhos; não faz merge automático.
- Módulo nativo de planilhas com API PHP e tabelas próprias. Grade paginada, edição, seleção de célula, barra de fórmulas, múltiplas folhas, navegação vertical por teclado, colagem TSV, desfazer/refazer em memória, adição de linhas/colunas, busca por nome na página atual, favoritos, duplicação, exclusão lógica e restauração.
- Vínculos múltiplos a projetos do mesmo workspace, criação a partir do projeto, navegação de volta ao projeto e filtragem na biblioteca. IDs do JSON autoritativo, sem foreign keys para entidades reprojetadas. Vínculos antigos indisponíveis permanecem removíveis.
- Fórmulas básicas com parser restrito, sem eval/Function. Referências entre folhas, intervalos, limites de custo/profundidade e erros explícitos. CSV calculado e protegido contra injeção; importação CSV como dados literais; backup JSON preserva fórmulas. Importação sempre cria outro workbook.
- Autosave com debounce, versões, revisões imutáveis, retry limitado em frequência, bloqueio em 409, backup local por página, aviso antes de sair e exportação de rascunhos de outras sessões.
- Dashboard orientado a prazos e pendências reais. Tokens CSS e opção explícita de tema claro, compatível com a validação PHP. Proteções visuais iniciais de viewer; autorização definitiva continua no servidor.

## Auditoria confirmada e riscos

| Prioridade | Evidência / reprodução | Impacto | Tratamento / complexidade |
|---|---|---|---|
| P1 | Workflow anterior aceitava event=pull_request no modo manual e não comparava SHA com master | Publicação de pacote fora da versão autorizada | Validador dedicado + testes; baixa |
| P1 | `NolvyaServer` usava `nolvya:unsaved:<workspace>` em todas as abas; `clearDraft()` removia a mesma chave | Perda do backup de outra edição | Namespace por usuário e página; média |
| P1 | Bootstrap entrega role, mas mutações visuais existentes não a usavam | Viewer aparentava editar e recebia rejeição do backend | Guarda de salvamento e ações principais; auditoria exaustiva dos módulos legados continua pendente |
| P2 | settings e WorkspaceValidator só aceitavam Dark/Black/System; System claro mantinha paleta escura | Ausência de tema claro real | Adicionada opção Light; contraste completo de todas as telas ainda precisa revisão |
| P2 | `resources/NolvyaOne.server.html` contém múltiplas reatribuições de render/homePage e módulos inline | Alta complexidade de regressão | Novos módulos externos; extração integral ainda pendente |
| P2 | `bill-toggle-paid` avança dueDate recorrente sem registro de pagamento independente | Histórico financeiro insuficiente | Confirmado por inspeção, ainda não alterado |
| P2 | Traduções em `applyRuntimeLocalization` alteram texto do DOM | Fragilidade ao evoluir interfaces | Novos módulos evitam depender da tradução global; migração integral pendente |
| P2 | `source.html` e `server.html` são diferentes; `public/index.php` carrega somente server | Edições no arquivo errado não chegam ao aplicativo PHP | Server mantido como destino; source não foi sincronizado artificialmente |
| P3 | Vault usa metadados no workspace | Usuário pode interpretar registro como upload | Upload real e revisão completa dos textos ainda pendentes |

A versão do código servida efetivamente pela HostGator não foi inspecionada. Não se equipara master a produção verificada. Não foi feita auditoria completa de todos os módulos ou prova de ausência de vulnerabilidades.

## Decisão de engine

Foram consultadas as documentações oficiais de Univer Sheets (https://docs.univer.ai/guides/sheets) e Jspreadsheet CE (https://github.com/jspreadsheet/ce/blob/master/package.json). CE declara MIT; recursos comerciais de fórmula são distintos (https://jspreadsheet.com/docs/custom-formulas). Univer oferece componentes e extensões com capacidades/licenças distintas.

Nesta etapa, foi adotado um editor nativo **limitado**, sem instalar dependências comerciais ou mudar a stack. Não é equivalente a Excel/Univer. A decisão permite validar contrato, autorização, concorrência e vínculos antes de integrar uma engine maior. Não foi executado benchmark comparativo dessas bibliotecas; essa avaliação permanece aberta. O parser e a UI ficam separados para futura substituição. Nenhum CDN foi adicionado à aplicação.

Limites: 10 folhas, 500 linhas, 50 colunas, 25.000 células preenchidas, 2.000 caracteres por célula, 1 MiB por workbook; 50 linhas renderizadas por página. Fórmulas: SUM/SOMA, AVERAGE/MÉDIA, MIN, MAX, COUNT, COUNTA, IF/SE, AND/E, OR/OU, ROUND/ARRED, SUMIF/SOMASE, COUNTIF/CONT.SE. Não implementa wildcard em critérios, compatibilidade integral de coerção Excel ou renomeação automática de referências entre folhas. Use nomes de folhas entre aspas simples ao conter espaços.

## Contrato e API

`GET /api/spreadsheets.php`: metadados, páginas de 100 via offset; `deleted=1` para lixeira. Filtro de projeto e busca do frontend operam **na página carregada**.

`GET ?id=<id>`: `{id, version, deleted, book}`. `revisions=1&offset=0`: 50 revisões por página. `revision=<n>`: conteúdo daquela revisão com a versão atual do workbook no envelope.

`POST`: `{action: create|save|delete|restore, id?, version?, book?}`. Header `X-CSRF-TOKEN`. Identidade e workspace exclusivamente da sessão. A versão é obrigatória para alterar um workbook existente. `book`: `{schemaVersion:1,name,favorite,projects:[],sheets:[{id,name,rows,cols,cells:{A1:"texto"}}]}`.

401 sem autenticação, 403 sem autorização, 404 fora do workspace/inexistente, 409 conflito, 419 CSRF, 422 contrato inválido, 413 excesso de payload, 429 limite por sessão, 503 migração ausente. Nenhum dado financeiro/projeto é alterado pelo módulo.

## Banco, implantação e recuperação

1. Manter PR em revisão, sem merge automático. A master participa do deploy automático.
2. Em ambiente isolado, importar schema e repetir a migration para provar idempotência. Executar os testes de integração.
3. Antes de produção, obter autorização explícita e backup integral verificável do banco e arquivos.
4. Executar `database/upgrade_2026_10_spreadsheets.sql` explicitamente no banco autorizado. O workflow **não executa SQL**.
5. Publicar os arquivos da versão aprovada. A API retorna 503 se as duas tabelas não existirem, sem afetar o bootstrap do workspace.
6. Smoke test com usuário owner e viewer e dois workspaces. Verificar criação, recarga, vínculo, concorrência e restauração.
7. Em rollback de arquivos, manter as tabelas novas e seus dados. Não executar DROP nem resets. Exportar dados novos antes de qualquer restauração integral de banco para não perder edições posteriores ao backup.

O rollback para a aplicação antiga pode rejeitar workspaces salvos com `theme=Light`; normalizar apenas esse campo para Dark em uma migração aprovada antes de reverter o validador. Não há mudança da versão estrutural do workspace. Planilhas não participam dos snapshots antigos do workspace; suas revisões são independentes. Backups operacionais devem incluir as duas tabelas novas.

## Validação e limites da entrega

Executados localmente: 29 testes JS de fórmulas/CSV/rascunhos, regressão de timeline com 120 mil eventos, 3 testes Python de origem de deploy e análise sintática JS. A execução CI subsequente (39724655898) aprovou lint PHP, testes PHP, integração MySQL e o teste Chromium com API simulada. O ambiente local não possuía PHP/MySQL nem Chromium, e a tentativa de obter Chromium recebeu arquivo inválido. Não houve execução PHP ou validação visual local. O teste de viewport de 390 px foi executado no CI.

O teste Playwright usa HTTP simulado para verificar a UI. O teste MySQL é separado. Isso não equivale a E2E completo browser → PHP → MySQL. Capturas de tela só devem ser consideradas evidência se o teste realmente concluir.

## Pendências explícitas do master prompt

Esta entrega **não conclui o master prompt inteiro**. Faltam: refatoração completa, modernização profunda de Projetos/Core/Flow e demais módulos; navegação agrupada; Today/notificações/templates de projeto/analytics; histórico financeiro; internacionalização completa; PWA; upload real; dashboard configurável; planilhas com seleção de intervalos, preenchimento por arraste, formatação, filtros, ordenação, gráficos, XLSX/PDF, exclusão estrutural com correção de referências, restauração de revisão pela UI, indicadores/tarefas derivados de células, colaboração; testes E2E reais de login e de todos os módulos, performance e acessibilidade WCAG em todos os tamanhos solicitados. A revisão de segurança de viewer nos módulos legados ainda não é exaustiva.

Não publicar como produto pronto nem marcar todas as fases como concluídas com base neste PR.
