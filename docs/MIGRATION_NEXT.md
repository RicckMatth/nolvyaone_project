# Próxima etapa: normalização do domínio

Esta entrega prioriza **paridade funcional e segurança de hospedagem**, persistindo o workspace completo no MySQL com controle de versão.

A próxima evolução recomendada é migrar progressivamente do payload agregado para tabelas de domínio:

- [x] `entities` (Phase 08 - Projection Foundation, payload remains authoritative)
- [x] `relationships` (Phase 08 - Projection Foundation, payload remains authoritative)
- `constellations` + pivot
- `bills`
- `flows` / `flow_nodes` / `flow_edges`
- `activity_events`
- `history_changes`
- `notes`
- `study_subjects` / `study_cards`

Faça isso módulo por módulo, mantendo o adaptador atual como camada de compatibilidade até todos os endpoints estarem cobertos por testes.
