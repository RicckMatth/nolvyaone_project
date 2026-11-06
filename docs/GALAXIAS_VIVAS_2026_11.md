# Galáxias Vivas — integração ao Nolvya One (2026-11-06)

## Origem e objetivo

O renderizador é uma adaptação do arquivo **Galaxias_Vivas.html** enviado pelo usuário: múltiplas galáxias espirais com núcleo denso, braços de partículas brilhantes, névoa de gradiente, estrelas de fundo, repulsão do cursor e ondas disparadas ao clicar ou tocar.

O código original foi transformado em um módulo reutilizável com contextos independentes e ciclo de vida por componente. A implementação preserva os grafos SVG, eventos de navegação e conexões do Nolvya: as partículas são desenhadas em uma tela **atrás** dos elementos clicáveis e não recebem eventos diretamente.

## Locais integrados

- **Página inicial**: o fundo de \`#worldGraph\` é Galáxias Vivas.
- **Nolvya Core**: fundo de \`#coreGraph\` e de qualquer \`.graph-shell\`.
- **Página Galáxias** (\`#/galaxies\`): palco amplo, animação com repulsão, ondas, pausar/retomar e tela cheia.
- **Constelações**: prévias animadas em \`.const-card .orbital\`.
- **Automações Beta** (\`#/automations\`): galáxia no cabeçalho com camada de contraste; formulário e download de scripts permanecem locais.

O renderizador antigo de fundo foi desativado no \`one-universe.js\`. A central de níveis Membro One, o modo de foco, os relatórios e os controles de zoom do grafo foram preservados.

## Configurações

Em **Configurações → Aparência** há uma seção **Galáxias Vivas** com:

- Paleta: nebulosa violeta, aurora azul, poeira dourada, aurora Nolvya, azul profundo e esmeralda estelar
- Qualidade automática, econômica, equilibrada ou ultra
- Velocidade de rotação de 0,2× a 2×
- Intensidade de brilho de 40% a 160%
- Interruptores de animação e reação a mouse/toque
- Restaurar padrões

Por serem preferências de apresentação, os valores são salvos apenas em \`localStorage\`, não no workspace MySQL. A central Membro One usa as chaves existentes \`nolvya:galaxy\` e \`nolvya:motion\`, e agora atualiza também o novo renderizador.

## Estabilidade e acessibilidade

- Respeita \`prefers-reduced-motion\` e a configuração Nolvya **Movimento reduzido**.
- Reduz a quantidade de partículas e limita a taxa de quadros em dispositivos móveis, com economia de dados ou CPU limitada.
- Usa \`ResizeObserver\` para redimensionar conforme o componente, \`IntersectionObserver\` para animar apenas superfícies visíveis e \`MutationObserver\` para montar/desmontar conforme a navegação.
- Todos os canvases usam \`pointer-events: none\`, sem impedir cliques/arrastos no grafo e nos formulários.
- O código não usa bibliotecas externas, APIs de rede ou \`eval\`.

## Testes

- \`node --check public/assets/galaxias-vivas.js\`
- \`node tests/galaxias_vivas_contract.test.cjs\`
- \`node tests/one_ui.test.cjs\` via Playwright da CI, cobrindo a galáxia no Core, home, galeria, configuração persistente e cabeçalho de Automações Beta em desktop e celular.

A migração do MySQL não é necessária para este recurso.
