# Stream Deck no Pulse

Acesso em **Ferramentas → Stream Deck**. O Deck não substitui nenhum aplicativo existente.
**Fixar na barra lateral** é opcional, começa desmarcado e é salvo na conta junto do layout.
O painel usa o PWA existente; um navegador que permite instalar mostra **Instalar app**,
caso contrário o botão de instruções explica as opções disponíveis.

Antes de validar numa instalação de teste, aplique
`database/migrations/20261206_pulse_deck.sql`. É uma migração aditiva e não migra nem altera
dados existentes. A tabela é privada por usuário, não por espaço Pulse.
Layouts e atalhos do PC são apenas configuração nesta etapa; navegar entre páginas do Deck
já funciona. Não há executável, download, pareamento, canal de comandos ou APK nesta entrega.

## Validação
- `php tests/pulse_deck_validation.php` testa o contrato de entrada.
- `node --test tests/pulse_mobile_contract.test.cjs` verifica navegação e instalação existentes.
- `node tests/pulse_deck_browser.cjs` usa Playwright e Chromium, dados sintéticos e API simulada.
- No Android, instale o Nolvya em uma aba normal do Chrome e abra pelo ícone. Entre em
  Ferramentas, fixe e desafixe o Deck, edite um botão, recarregue e confira o layout.
- O teste automatizado não comprova execução no Windows nem a caixa nativa num aparelho real.

## Limites para a próxima fase
O servidor Nolvya deve vincular um computador à conta uma vez, com QR temporário e revogável,
sem exigir pareamento após reinício. O Companion fará uma conexão de saída autenticada.
Cada pedido deve ter identidade, prazo e confirmação do Companion. O PC validará ações
permitidas localmente; não haverá terminal remoto, repetição de ação antiga nem abertura
de porta no roteador. Validar a hospedagem antes de decidir o transporte.
