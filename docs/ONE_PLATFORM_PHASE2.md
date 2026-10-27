# Nolvya One — Fase 2 (Issue #16): dashboard, galáxias e PWA

## Implementado

- **One Pulse**: cartões de dashboard rearranjáveis por drag-and-drop e controles de teclado (Alt+↑/↓), mover para cima/baixo, ocultar/exibir e restaurar. O layout é salvo com a chave `nolvya:pulse:layout:v2:<user.publicId>:<workspace.publicId>` exclusivamente no navegador. Não são armazenadas tarefas, documentos, estados privados ou senhas nessa chave.
- **One Universe 2.0**: controles explícitos de aproximação, afastamento, ajuste de enquadramento, modo imersivo e ajuda acessível. Usam o motor de grafo já existente, portanto arrastar, pinçar, zoom de roda, ações de nós e permissões permanecem preservados. `Escape` sai do modo imersivo.
- **Atmosfera**: camada de nebulosas, melhorias nas ferramentas em celular e frame pacing adaptativo (meta 30 FPS em dispositivos econômicos/móveis, até 60 FPS em desktops capazes). Preserva `prefers-reduced-motion`, visibilidade e proteção contra consumo desnecessário.
- **PWA**: manifesto standalone com ícones PNG reais 192 e 512, atalho de Projetos e Universo, worker `network-only` e página de falta de conexão. Registro do worker na landing page, telas de login/cadastro e aplicação autenticada; botão de instalação do site público somente quando o navegador fornecer `beforeinstallprompt`.
- **Testes**: checagem de estrutura PNG e manifesto, segurança do worker e sem armazenamento de workspace privado; teste de navegador do dashboard e do modo imersivo desktop/mobile.

## Restrições importantes

1. Personalização **por conta e workspace no mesmo dispositivo**. Sincronizar o layout entre navegadores exige uma futura tabela específica de preferências de usuário, migração SQL revisada e autorização explícita; nenhuma tabela foi criada nesta fase.
2. O app é instalável como **PWA em navegadores Android compatíveis**, não é um APK/AAB, não está publicado na Play Store e não usa APIs nativas.
3. Sem rede, os dados autenticados não são exibidos do cache; há somente uma resposta explicativa. Sincronização offline com edição e tratamento de conflitos pertence à Fase 4.
4. As melhorias visuais reutilizam a base existente e não mudam gráficos de terceiros nem o conteúdo armazenado.
5. Nenhuma assinatura ou compra Premium foi ativada.
6. Em produção HostGator, validar HTTPS, tipo MIME do manifesto, install prompt no Android real, proteção de cache no perfil autenticado e interface touch.

## Checklist de aceite

- [ ] CI PHP/MySQL, teste de navegador desktop (1440px) e mobile (390px) concluídos.
- [ ] Ícones e manifesto servidos por HTTPS, sem erro MIME.
- [ ] Layout reordenável, teclado e ocultar/mostrar persistem após atualizar neste dispositivo.
- [ ] Modo imersivo entra e sai sem perder o conteúdo do grafo.
- [ ] Worker responde sem cache de conteúdo privado.
- [ ] Fluxo de instalação no Android confirmado em dispositivo físico.
- [ ] Não houve mutação do banco, migrações ou alterações de acesso Premium.

Issue #16. Não afirmar instalação Android real ou aprovação na Play Store sem validação no dispositivo.
