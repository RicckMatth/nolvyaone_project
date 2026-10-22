# Nolvya One — Auditoria inicial e plano de modernização
**Data:** 22/10/2026 · **Base auditada:** `master@993aa5f0bce829a9f00f1cec93c12f4f1102909a`  
**Status:** auditoria estática inicial + implementação incremental no PR #9; não é certificação de produção.

## Escopo efetivamente examinado

Árvore da branch `master`, principais classes de autenticação/persistência/projeção, bootstrap, validador de workspace, snapshots, frontend server/source, schema, endpoints e workflows. Não houve acesso ao banco real, screenshots reais de todas as páginas, teste cross-browser ou inspeção dinâmica da HostGator. Evidência estática nunca deve ser confundida com incidente em produção.

- `public/index.php` serve efetivamente **`resources/NolvyaOne.server.html`** após injeção de bootstrap e nonce CSP.
- `resources/NolvyaOne.server.html`: cerca de **8.440 linhas** e **467 KB** de texto; `resources/NolvyaOne.source.html`: cerca de **8.004 linhas** e **447 KB**. Divergem; um processo de build/diff verificável ainda precisa ser estabelecido.
- O backend já dispõe de CAS em `WorkspaceRepository::saveState()`, snapshots de workspace, `WorkspacePolicy`, CSRF e validação de `schemaVersion=3`. São bases que devem ser preservadas.
- O deploy publica arquivos via FTPS. Migrações SQL **não** são executadas automaticamente.
- A branch `master` respondeu na API como `protected:false`; a proteção contra merge acidental/forçado depende de regras adicionais no GitHub.

## Registro de achados priorizados

| ID | Nível | Classificação | Evidência / reprodução | Impacto | Complexidade | Situação |
|---|---|---|---|---|---|---|
| SEC-01 | P0 | **Falha confirmada** | No `.github/workflows/deploy-hostgator.yml` anterior, `workflow_dispatch` aceitava `run_id` cujo evento podia ser `pull_request`; não exigia `head_sha == HEAD(master)`. Escolher um CI antigo aprovado era suficiente para passar a verificação de procedência. | Publicação indevida de pacote não autorizado. | Baixa | Corrigido nesta branch; CI de `push` na `master` e SHA atual obrigatório. |
| SEC-02 | P0 | **Risco confirmado de configuração** | Resposta da API `GET /branches/master` indicava `protected:false`. | Merge/push sem checagens de PR ou aprovação. | Média | Exige configurar branch protection/ruleset na plataforma GitHub. |
| SYNC-01 | P1 | **Falha de design confirmada** | `NolvyaServer` compartilhava a chave `nolvya:unsaved:<workspace>` entre abas no `localStorage`. Abrir e editar em duas abas regravava a mesma cópia de recuperação. | Sobrescrita do rascunho local, apesar do CAS no banco. | Baixa | Alterado para identificadores isolados por instância, mantendo recuperação de chaves legadas. |
| ARCH-01 | P1 | **Dívida técnica confirmada** | Estado, UI, roteamento, serviços, CSS e listeners convivem no arquivo server HTML monolítico. | Custo de manutenção elevado, regressões e baixa testabilidade. | Alta | Extraído novo módulo de planilhas para CSS/JS separados; outros módulos ainda pendentes. |
| ARCH-02 | P1 | **Dívida técnica confirmada** | Duas versões HTML grandes, sem regra de reconciliação declarada. O bootstrap serve apenas `server.html`. | Divergência entre código editado e implantado. | Média | Documentar source/server e criar build determinístico em fase posterior. |
| UX-01 | P1 | **Inconsistência confirmada** | A página de configurações do server ainda exibe texto de edição local, sem backend/autenticação; porém `public/index.php` usa autenticação real. | Usuário recebe descrição enganosa da aplicação. | Baixa | Correção pontual pendente; não significa backend ausente. |
| ACL-01 | P1 | **Risco em verificação** | `WorkspacePolicy::requireWriteState` nega `viewer` no backend. A interface legada exige avaliação ação-a-ação para esconder controles mutáveis. | Erros de permissão e UX confusa; não comprova elevação de privilégio. | Média | Módulo novo consulta role e esconde edição; restante da UI a auditar dinamicamente. |
| DATA-01 | P1 | **Risco de evolução** | Contrato JS/PHP trabalha em schema 3. Notas/estudos/radar foram adicionados por extensões no HTML. | Mutações e migrações futuras podem divergir. | Alta | Planilhas implementadas em agregado relacional próprio sem alterar schema 3; revisar demais entidades antes de migração. |
| FEATURE-01 | P1 | **Lacuna confirmada no HEAD base** | Não existiam API/tabelas/editor de planilhas nativas na árvore inicial. | Falta de recurso central. | Média/Alta | CRUD + editor básico adicionado no PR #9, pendente staging e migração. |
| I18N-01 | P2 | **Dívida técnica confirmada** | Um `TreeWalker` substitui textos já renderizados no DOM, em vez de centralizar os rótulos por chave. | Traduções frágeis e text nodes alterados posteriormente. | Alta | Refatoração incremental de i18n pendente. |
| FIN-01 | P2 | **Limitação confirmada** | Contas persistem com `paid`/`paidAt` no agregado; não foi identificada uma tabela de pagamentos recorrentes de múltiplas competências. | Histórico financeiro de parcelas limitado. | Média | Planejar ledger imutável de pagamentos; sem mutar registros existentes. |
| UI-01 | P2 | **Gap de design** | Temas validados pelo backend: `Dark`, `Black` e `System`; não há opção `Light` explícita no contrato. | Personalização incompleta. | Média | Novo módulo dá suporte à preferência do sistema; design system global pendente. |
| VAULT-01 | P2 | **Ponto a validar** | Auditar se cada item Vault representa metadado, URL remota ou bytes sob custódia do servidor. | Expectativas incorretas sobre sincronização de arquivos. | Alta | Não declarar upload real até existir endpoint, autorização e storage privado. |
| UX-02 | P3 | **Melhoria planejada** | Dashboard, projetos, gráficos de relacionamento, command palette e navegação exigem revisão visual e fluxos no navegador. | Eficiência e qualidade percebida. | Alta | Não abrangido no primeiro PR. |

**Severidade:** P0 = ameaça de publicação/integridade; P1 = alto impacto ou requisito central; P2 = qualidade relevante; P3 = refinamento/otimização. Complexidade é aproximação, não estimativa de prazo.

## 1º incremento implementado na branch

1. **Isolamento e segurança:** sem mudanças destrutivas em `workspace_states`; CAS nas planilhas; restrições de acesso por workspace; CSRF; guarda por role.
2. **Persistência relacional:** `workspace_spreadsheets` e `workspace_spreadsheet_revisions`, vínculos textuais com IDs válidos de projetos, histórico append-only de revisões e exclusão lógica.
3. **Frontend:** rota `#/spreadsheets`, listagem e busca, editor 40 × 12 células visíveis por folha, até 10 folhas, fórmula-bar, importação/exportação CSV, edição via teclado, desfazer/refazer por célula, status de salvamento e tela de erro; painel de planilhas nos detalhes de projetos.
4. **Fórmulas:** motor pequeno com whitelist e limites computacionais, sem `eval` nem `new Function`. Suporte a aritmética, intervalos e funções básicas em inglês/português.
5. **Guardrails:** testes novos para origem de artefatos, fórmulas, contratos estáticos e persistência MySQL no CI isolado.
6. **Operação:** instruções de migração manual e limitações estão em `docs/SPREADSHEETS_RELEASE.md`.

## Limites conhecidos — não anunciar como concluídos

- Não há importação/exportação nativa XLSX, motor Excel completo, gráficos, preenchimento por arraste, congelamento de colunas, filtros avançados, colaboração em tempo real nem restauração visual do histórico de planilhas.
- O editor inicial exibe grade de 40 linhas × 12 colunas; armazenamento aceita até 5.000 células preenchidas, 2 MB por workbook e 10 folhas.
- A recuperação de rascunhos é preventiva: conflito 409 exige exportação/revisão manual; não há resolução colaborativa de conflitos.
- Testes PHP/Node/MySQL em CI não substituem teste visual com navegador, teste móvel e staging autenticado.

## Etapas recomendadas após este PR

**Fase seguinte A — estabilização:** validar staging + migração, testar import/export, conflitos multiaba, leitor `viewer`, acessibilidade, telemetria de erros, ajustes da interface e orientação de permissões. Prioridade absoluta antes de merge.

**Fase seguinte B — design system:** tokens globais, biblioteca de ícones SVG, componentes de estado/feedback, modo claro, sidebar modular e testes visuais. Remover strings enganosas sobre backend/demo.

**Fase seguinte C — projetos e produtividade:** dashboard baseado em dados reais, cards/tabela, vinculações cruzadas, kanban/cronograma, dados derivados, painel executivo e preferências persistentes.

**Fase seguinte D — planilhas avançadas:** avaliação de engines open source/licenças, parsing XLSX seguro, múltiplas grades virtuais, gráficos, formatação, referências entre folhas, templates, importador e resolução de versões.

**Fase seguinte E — conhecimento, automação e Vault:** desacoplar páginas legadas gradualmente, validar operações de Flow, histórico/ledger financeiro e upload de arquivos com autorização e antivírus/validação de conteúdo.

## Regras de liberação

- PR revisto e verificações verdes no SHA exato; sem merge até autorização expressa.
- Backup completo e teste de recuperação fora de produção.
- Aplicação manual do SQL primeiro em staging; nunca confiar no deploy FTPS para alterações MySQL.
- Teste real de login/CSRF/role `viewer`, cross-workspace, multiaba e versão 409.
- Somente após aceite, plano de migração/reversão e revisão do workflow automático da `master`.
