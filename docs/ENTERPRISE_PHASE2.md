# Nolvya One Enterprise — Fase 2: TI

No editor Next, abra **Dados e configurações → Ferramentas** como Gestor. Publique **Central de Chamados** (inclui uma aba de base técnica) ou **Repositório Técnico & Snippets** (base técnica independente). Configure a visibilidade e habilite a edição para TI quando quiser delegar atendimento ou manutenção da base. Atribua o perfil TI em **Perfis do espaço**. Os módulos das fases 3–5 continuam desabilitados.

| Perfil | Chamados | Base técnica |
|---|---|---|
| Usuário | Abre, acompanha, responde e anexa prints apenas nos próprios chamados, quando a aba é visível. | Consulta e copia procedimentos nas abas visíveis. |
| TI | Acompanha os próprios chamados. Em abas que concedem edição, atende a fila, atribui técnico, registra respostas, conclui ou reabre. | Cria, revisa e arquiva procedimentos nas abas que concedem edição. |
| Gestor | Configura o módulo e atende a fila do espaço autorizado. | Configura permissões e pode editar procedimentos. |

A fila inclui Kanban e lista, filtros por projeto e status e busca por título, PA ou número. Estados: Aberto, Em atendimento, Aguardando peça/terceiro e Resolvido. Atendimento exige responsável; conclusão exige descrição da solução. Abertura, atribuição, respostas e mudanças aparecem no histórico. A conclusão gera aviso individual ao solicitante; a fila recebe aviso de novos chamados. A base técnica destaca código sem executá-lo, oferece busca, revisão e cópia literal.

Os SLAs padrão são 48h (baixa), 24h (normal), 8h (alta) e 2h (crítica). O Gestor pode configurar horas corridas de 1 a 720 por urgência. O prazo é calculado no servidor na abertura, inclui períodos em espera e não muda quando a regra é editada. O contador atualiza a cada segundo em tela. A conclusão congela o cálculo; reabrir retoma o prazo original.

O estado existente da Fase 1 é ampliado com `tickets` e `snippets` vazios ao carregar. O controle de versão corporativo continua separado dos documentos. Cada chamado contém `id`, `number`, `moduleId`, `projectId`, `requester`, `title`, `station`, `description`, `category`, `urgency`, `status`, `assignee`, `createdAt`, `updatedAt`, `slaDueAt`, `resolvedAt`, `events` e `attachments`. Cada procedimento contém `id`, `moduleId`, `title`, `description`, `language`, `code`, autoria, revisão e datas. Os avisos de chamado usam `ticketId` e destinatário privado ou audiência da fila técnica. A API filtra por conta, perfil, espaço, projeto e permissão da aba a cada operação.

Os prints ficam no MySQL em uma tabela isolada, provisionada na primeira anexação autorizada. Não são publicados na pasta web. PNG, JPEG e WebP são conferidos por assinatura e dimensões, até 1 MB e 16 MP por arquivo; máximo de três por chamado e 100 MB por espaço. O nome é gerado no servidor. O download valida novamente a permissão sobre o chamado e retorna o arquivo como anexo. Referência: [OWASP — controles de upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

Limites da fase: até 1.000 chamados, 500 procedimentos e 8 MB de metadados corporativos por espaço. Escopo global significa todos os projetos daquele workspace. Associação de pessoas a projetos, alertas externos, escalas e inventário de estações ficam para fases posteriores. A PA/Mesa é informada no chamado, sem exigir inventário pronto.

Validação: `node --test tests/code_highlight.test.cjs tests/enterprise_phase1.test.cjs tests/cover_customization_contract.test.cjs`; testes PHP `tests/helpdesk_test.php` e `tests/enterprise_mysql_test.php` em banco descartável. O segundo verifica que chamados, respostas, prints e snippets não modificam payload nem versão dos documentos.
