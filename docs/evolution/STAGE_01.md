# Etapa 01 — integridade do estado

Branch: evolution/01-state-integrity. Base: 87e2b14c20b9948784e1ff82170300b4905092b6.
Entrega parcial do plano mestre; nenhuma aba foi declarada integralmente reformulada.

## Diagnóstico anterior

Bootstrap inválido podia ativar seed demonstrativo em uma sessão real. Resposta 403 recarregava o estado e descartava edições locais. O formulário pessoal reatribuía createdAt e anunciava salvamento sem confirmação. Fechar a aba durante POST não era coberto quando remoteDirty já havia sido limpo. Tipos inválidos de personal eram convertidos em listas vazias.

## Alterações

- Bloqueio do shell e da bridge em bootstrap inválido, versão inválida, referências básicas inválidas e coleções pessoais malformadas.
- Módulo pessoal não inicializa sem bridge válida.
- Erros 401/403/409/413/422 preservam o estado em memória e interrompem repetição automática. Alterações posteriores mantêm o indicador de erro.
- Confirmação de sucesso exige ok estritamente true e versão exatamente seguinte.
- Edição durante POST continua pendente; beforeunload considera POST em andamento.
- Formulário preserva createdAt e mantém updatedAt atualizado; mensagem orienta aguardar o indicador.
- PHP rejeita personal com tipo escalar inválido e mantém null compatível com registros antigos.
- Cache keys dos scripts atualizadas.

## Arquivos

app/State.php; public/assets/app.js; public/assets/nolvya-life.js; resources/app-shell.html; tests/state_integrity.test.cjs; tests/state_integrity_browser.cjs; tests/PersonalStateIntegrityTest.php; .github/workflows/evolution-integrity.yml; docs/evolution/MASTER_PLAN.md; este relatório.

## Migrações

Nenhuma. Nenhum dado de produção foi lido, modificado ou migrado. Autenticação, CSRF, CSP e motores WASM permanecem intactos.

## Resultados locais

| Verificação | Resultado |
|---|---|
| node --check app.js / nolvya-life.js | Passou |
| node --test tests/state_integrity.test.cjs | 4/4 passaram |
| Suíte existente, antes | 26 passaram / 8 falharam |
| Suíte completa, depois | 30 passaram / 8 falharam |
| PHP lint e teste novo | Não executados: PHP ausente |
| MySQL, permissões e concorrência reais | Não executados: banco descartável indisponível |
| Playwright e sete larguras | Bloqueados: Chromium incompleto; download recebeu HTTP 403 |
| Revisão visual e acessibilidade | Pendente; não alegar aprovação |

Falhas preexistentes: automations_contract, cover_customization_contract (caso de capa HTTPS), galaxias_vivas_contract, mobile_layout, one_platform_phase2_contract, one_studio_contract, one_ui e spreadsheets_contract. Muitas verificam contratos da arquitetura anterior; precisam análise individual antes de atualizar expectativas. Não foram removidas nem alteradas para obter resultado verde.

O teste de navegador usa API simulada e cobre bootstrap inválido, edição/timestamp, confirmação/recarga, rejeições, offline e diagnóstico de overflow em oito abas × sete larguras. Não comprova isolamento PHP/MySQL nem conflito real de duas sessões. O relatório de overflow é diagnóstico e não uma aprovação automática de layout. Workflow novo executa somente testes em PR; dependência Playwright 1.62.1 restrita ao CI.

## Pendências reais

- Rascunhos permanecem na memória, não sobrevivem ao fechamento/recarga. Exportar antes de atualizar; persistência recuperável por usuário é etapa própria.
- Não há resolução visual de conflitos nem nova lixeira nesta branch.
- Validação cliente ainda não equivale a todo o schema PHP; dados históricos inconsistentes passam a exigir recuperação, não substituição automática.
- Imutabilidade de timestamps no servidor, calendário, dinheiro e referências profundas pendentes.
- Testes PHP/navegador e regressões existentes impedem classificar esta branch como pronta para produção.
- O design system, temas e evolução das abas constam do plano e ainda precisam de implementação.
