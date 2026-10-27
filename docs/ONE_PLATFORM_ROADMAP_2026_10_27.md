# Nolvya One — evolução por dependências (27/10/2026)

## Diagnóstico da arquitetura atual

- Produção PHP 8.3 + MySQL / HostGator por FTPS, sem migração SQL automática.
- O estado principal reside em `workspace_states` com `schemaVersion=3`, validado pelo `WorkspaceValidator` e salvo com controle de versão otimista; snapshots e projeções transacionais exigem proteção.
- `resources/NolvyaOne.server.html` permanece monolítico e não é igual a `source.html`. Adicionar recursos isolados em CSS/JS/PHP diminui risco de regressão.
- Usuário e workspace sempre obtidos da sessão; não confiar em identificadores fornecidos pelo navegador.
- Flow legado registra regras para pulse/timeline; automação genérica e execução assíncrona não existem.
- Planilhas permitem importar CSV, mas a disponibilidade depende do schema de planilhas já instalado.

## Dependências das dez prioridades

| Item | Pré-requisito | Etapa | Estado |
|---|---|---|---|
| One Pulse | Agregação consistente de dados do workspace | 1 | Painel funcional somente leitura |
| One Quest | Marcos confiáveis da camada Membership | 1 | Conquistas adicionais sem conceder Premium |
| One Templates | Contrato CSV e importação já existente | 1 | Cinco modelos baixáveis |
| One Universe 2.0 | Canvas existente e ciclo de vida do SVG | 1 / 2 | Parallax e duas paletas extras; zoom/gestos avançados pendentes |
| One Analytics | Autorização Premium do backend | 1 / 3 | Indicadores + diagnóstico protegido, previsões pendentes |
| One Flow | DSL de regras, autenticação, idempotência, jobs e log de execução | 1 / 3 | Simulador read-only; execução e agendamento pendentes |
| One Brain | Provedor/segredos no servidor, consentimento, ACL e redução de dados | 1 / 3 | Orientações por regras; IA generativa pendente |
| One Mobile | HTTPS, manifest, navegação toque e instalação PWA | 1 / 2 | Base PWA experimental + tela offline segura; Android App Bundle pendente |
| One Connect | OAuth/webhooks assinados, renovação, escopos, armazenamento de tokens | 3 | Catálogo e disponibilidade transparentes; nenhuma conexão ativa |
| One Offline | Sincronização incremental, fila, conflito 409, armazenamento criptografado | 1 / 4 | Falha de rede com tela segura; rascunhos offline pendentes |

## Etapa 1 — entregáveis deste PR

- `app/OneStudio.php`: cálculo determinístico de métricas, conquistas, orientação e pré-visualização de gatilhos, sem mutações.
- `public/api/one-studio.php`: endpoints GET autenticados, sem cache, escopo do workspace validado. Analytics Premium negado sem autorização de servidor.
- `public/assets/one-studio.js/css`: One Studio acessível no menu lateral e no topo mobile. Painéis Pulse, Quest, Templates, Flow, Brain, Connect, Mobile e Analytics.
- Modelos CSV de projetos, estudos, finanças, hábitos e conteúdo; importação manual no editor de planilhas. Não substitui nem regrava o workspace.
- Universe: parallax do ponteiro e duas paletas, preservando respeito a movimento reduzido, 30 FPS e política de visibilidade.
- `manifest.webmanifest`, ícone SVG e service worker sem cache privado: página offline informativa. Alguns navegadores podem exigir ícones raster para promoção da instalação; validar no Chrome Android real.
- Testes unitários PHP, contratos JS e teste do Studio no navegador desktop/celular via GitHub Actions.

## Etapa 2 — Aplicativo e experiência avançada (próxima implementação)

- Ícones raster 192/512 e verificações Lighthouse, instalação, navegação SPA, splash, acessibilidade, safe-area e feedback de rede.
- One Universe: navegação por zoom e agrupamentos, gestos multi-toque, qualidade adaptativa e perfis de desempenho; preservar suporte a teclado.
- One Templates: aplicar modelos sem apagar dados, através de mutations de domínio validadas no backend (não sobrescrever todo workspace).
- One Pulse: salvar preferências do painel por usuário, compatíveis com colaboração e múltiplas abas.
- Segurança de sessões em PWA e smoke tests no Chrome Android.

## Etapa 3 — Execução e valor Premium

- One Flow: modelo de triggers/conditions/actions, ACL por workspace, fila persistente, idempotência, tentativas com backoff, limite de execução, simulação e trilha auditável. Nunca executar webhooks sem escopo/assinatura.
- One Brain: integração de modelo apenas via backend com segredos privados, escopo mínimo por usuário, transparência sobre dados enviados e custo de tokens.
- One Analytics: séries temporais reais, snapshots analíticos e dashboards; diferenciar medido de estimado.
- One Connect: OAuth com PKCE/state, refresh tokens criptografados e revogação; webhooks HMAC e mitigação SSRF.
- Permissões Premium gerenciadas no servidor, sem cobrança habilitada enquanto fechado para compras.

## Etapa 4 — Offline editável e Android Store

- IndexedDB criptografado por sessão, fila durável, resolução de conflitos e replay idempotente de mutations, revogação no logout e controle de armazenamento.
- Testes multiaba e cross-device com interrupções de rede, upgrades do SW e rotatividade de token.
- Build Android via TWA/Capacitor conforme funcionalidades nativas, conta Play Console e preparação para Google Play Billing conforme políticas aplicáveis.

## Critérios de liberação

1. CI em PR aprovado no SHA; merge em master somente após testes verdes.
2. GitHub Actions de master deve passar antes de deploy FTPS automático.
3. Deploy preserva `.env` e dados, sem DDL, deletar arquivos ou migrar SQL.
4. Smoke test de homepage e login não substitui auditoria autenticada real.
5. Features apenas anunciadas como ativas quando a API e a interface forem verificadas.
