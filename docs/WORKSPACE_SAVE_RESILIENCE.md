# Etapa 2 — persistência resiliente do workspace

## Alterações

- O estado pendente é mantido em memória até que a API confirme a gravação.
- Falhas de rede e HTTP 429/5xx acionam novas tentativas com atraso progressivo (máximo 30 segundos).
- Respostas HTTP 409 bloqueiam sobrescritas automáticas e preservam um rascunho local.
- Erros não recuperáveis também suspendem o salvamento automático e oferecem exportação do rascunho.
- Cada alteração salva um rascunho no localStorage, limitado a 8 MiB de texto JSON.
- Ao reabrir a aplicação com um rascunho não confirmado, surge um alerta e um botão para exportar o JSON, sem sobrescrever o servidor.
- O fechamento da aba não tenta enviar payloads grandes com fetch keepalive (que pode falhar por limites do navegador).
- O indicador de alterações pendentes só é limpo após confirmação válida do servidor.

## Limitações conhecidas

- localStorage pode estar indisponível ou cheio; nesses casos o usuário precisa exportar manualmente.
- Rascunhos locais **não são criptografados**. Não usar dispositivos compartilhados para dados sensíveis.
- Duas abas abertas no mesmo navegador compartilham a chave do rascunho local; requer melhoria adicional para recuperação individual por aba.
- Uma confirmação perdida pode deixar rascunho local mesmo quando o servidor gravou com sucesso. O alerta conservador evita sobrescrever dados.
- O sistema ainda não implementa mesclagem automática de alterações conflitantes.
- Sem execução real de navegador e servidor, não se pode afirmar que os testes abaixo passaram.

## Plano de teste manual obrigatório (em staging, antes do deploy)

1. Abrir o workspace, editar um projeto, aguardar a gravação e recarregar: os dados devem persistir e o rascunho deve ser limpo.
2. Simular modo offline nas ferramentas do navegador, editar dados, esperar o aviso e reconectar: o estado deve ser reenviado e persistido.
3. Com a rede offline, editar e fechar a aba. Reabrir: deve aparecer aviso e botão para baixar rascunho JSON.
4. Abrir o mesmo workspace em dois navegadores; salvar em A, editar em B: B deve receber conflito HTTP 409 e **não** sobrescrever A.
5. Simular erro HTTP 422 (payload inválido): não deve ocorrer loop de requisições; o rascunho deve permanecer disponível.
6. Criar workspace grande próximo do limite de 8 MiB: observar limites de localStorage e comportamento de aviso.
7. Verificar que o rascunho não é compartilhado entre workspaces distintos e que dados não permanecem em dispositivo público após logout.
8. Verificar a integridade de notas, projetos, contas, estudos, histórico e relacionamentos após reconexão.

**Não fazer merge/publicação sem executar esses testes.**
