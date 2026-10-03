# Tutorial guiado da Nolvya

## Comportamento

- O tutorial é contextual e independente por página.
- Na primeira visita a uma página elegível, a Nolvya abre o guia automaticamente.
- O guia começa explicando a finalidade da página, depois destaca áreas relevantes e, em seguida, os botões visíveis naquela tela.
- Botões recebem também um `title` contextual para ajuda rápida ao passar o mouse.
- O botão `? Guia` no topo reabre manualmente o tutorial da página atual.
- `Pular por agora` fecha o guia sem mudar a preferência permanente.
- A opção `Não mostrar novamente nesta página` afeta apenas a chave da página atual.
- Desativar o tutorial em `Projetos` não afeta `Core`, `Contas`, `Estudos`, `Radar` etc.
- Em páginas de detalhe que compartilham a mesma estrutura, a preferência é por tipo de página, não por registro. Ex.: todos os detalhes de projetos usam `projects.detail`.

## Persistência

No PHP, a preferência é gravada na tabela `user_tutorial_preferences` por:

- `user_id`
- `workspace_id`
- `page_key`

Isso torna a escolha individual por pessoa, workspace e página.

Se o endpoint do servidor estiver temporariamente indisponível, o frontend mantém um fallback local e tenta preservar a experiência sem quebrar a interface.

## Páginas cobertas

O sistema possui guias dedicados para:

- Início
- Core
- Pulse
- Constelações
- Detalhe de constelação
- Projetos
- Detalhe de projeto
- Contas
- Notas
- Estudos
- Radar
- Linha do Tempo / Time Machine
- Simulação
- Flow
- Editor do Flow
- Vault
- Identidade
- Configurações
- Sessão de Foco
- Contexto individual de entidade

Rotas novas sem definição específica continuam recebendo um guia genérico e explicações dos botões visíveis.

## Atualização de banco existente

Execute:

`database/upgrade_2026_10_tutorials.sql`

Instalações novas que importarem `database/schema.sql` não precisam executar o upgrade separadamente.
