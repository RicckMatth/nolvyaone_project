# Planilhas Nolvya One — notas de liberação incremental

Este é o primeiro módulo nativo de planilhas. **Não é um substituto completo para Excel nem autorização para deploy.** Todo o trabalho permanece no PR #9 (draft).

## Banco de dados

O estado `workspace_states.payload` **não muda**. Planilhas são isoladas em duas novas tabelas, `workspace_spreadsheets` e `workspace_spreadsheet_revisions`; a segunda preserva o payload anterior a cada alteração e antes da exclusão lógica.

- Instalação nova: `database/schema.sql` já declara as tabelas.
- Instalação existente: fazer backup, testar a restauração, aprovar e aplicar **manualmente** `database/upgrade_2026_10_spreadsheets.sql` em staging antes de publicar os arquivos.
- O workflow FTPS envia apenas `app/`, `public/`, `resources/` e `scripts/`: não executa SQL.
- Se as tabelas não existirem, `GET /api/spreadsheets.php` responde `503 MIGRATION_REQUIRED` e a interface apresenta erro real, sem simular dados.
- **Não fazer alterações manuais de banco em produção neste PR.** Solicitar autorização explícita e uma janela de migração para produção.

## API

`GET /api/spreadsheets.php`: metadados das planilhas do workspace.  
`GET /api/spreadsheets.php?id=<hex32>`: dados de uma planilha autorizada.  
`POST /api/spreadsheets.php`: JSON + token CSRF. Ações: `create`, `save`, `delete`.

`save` exige `id`, `version`, `title`, `projectId` opcional, `data`, `favorite`, `archived`. Conflito devolve 409 com `currentVersion`. `delete` exige a revisão atual e usa `deleted_at`, sem apagar fisicamente os dados. IDs de projeto devem pertencer ao workspace autenticado.

Roles owner/admin/member podem criar/editar; viewer pode somente consultar. Toda leitura/gravação é limitada pelo workspace da sessão.

## Interface e limites técnicos

- Rota: `#/spreadsheets`; suporte a `#/spreadsheets/<id>`.
- Lista/pesquisa, novo workbook, renomear, selecionar projeto, marcar favorito, arquivar, exclusão com confirmação, salvamento e indicação visual de erro.
- Editor inicial 40 × 12 células na grade; até 10 folhas/workbook; até 5.000 células preenchidas e 2 MB/workbook, embora apenas 40 × 12 sejam editáveis na interface desta fase.
- Selecionar célula, editar, fórmula-bar, Enter para navegar, colagem de grade TSV, desfazer/refazer por célula, CSV import/export, JSON export para preservação do rascunho.
- Fórmulas: `SUM/SOMA`, `AVERAGE/MÉDIA`, `MIN`, `MAX`, `COUNT/CONT.NÚM`, `COUNTA`, `IF/SE`, `AND/E`, `OR/OU`, `ROUND/ARRED`, `SUMIF/SOMASE`, `COUNTIF/CONT.SE`. Motor parser com orçamento; não executa JavaScript livre.
- Não suporta XLSX, gráficos, cálculo entre folhas, colaboração em tempo real, menus de formatação complexa, intervalos definidos por nome ou compatibilidade total de funções Excel.
- Exportação CSV neutraliza valores que poderiam ser interpretados como fórmula por outros programas. CSV importado fica restrito à grade visível.
- Persistência depende da rede. Rascunhos permanecem no `sessionStorage` da aba para exportação; conflito de revisão bloqueia salvamento até revisão humana.

## Checklist de staging (manual, obrigatório)

1. Backup e restauração verificada do banco staging.
2. Executar migração SQL manualmente no banco staging isolado.
3. Fazer login como owner; criar duas planilhas, editar células, sair e entrar; confirmar persistência.
4. Relacionar planilha a projeto; verificar painel no projeto; remover/arquivar projeto e observar as referências.
5. Abrir duas abas e editar a mesma planilha; confirmar que a segunda gravação recebe 409 sem sobrescrever.
6. Testar viewer: grade em leitura, sem botões de edição; POST manual retorna 403.
7. Confirmar que workspace A não lê, altera nem exclui planilhas do workspace B.
8. Importar CSV válido; testar entradas malformadas, fórmulas circulares, dados volumosos e exportação.
9. Verificar acessibilidade/foco/teclado, responsividade mobile e console em pelo menos dois navegadores.
10. Rever CI e aprovação, rollback, migração da produção e regra de branch antes de merge.

## Reversão

Reverter os arquivos da aplicação **sem DROP TABLE nem exclusão de dados**. Novas tabelas podem ficar preservadas até um procedimento de revisão e exportação. Reverter `database/schema.sql` no Git não desfaz uma migração executada manualmente. Em caso de incidente, colocar módulo em manutenção antes de tentar migrações reversas; usar histórico e backups para recuperar.
