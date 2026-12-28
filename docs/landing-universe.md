# Página pública Nolvya One

A página de visitantes é renderizada por resources/welcome.php, incluída pela rota PHP existente. A autenticação e a área de usuários continuam nas rotas atuais. Os arquivos public/assets/universe-* são servidos como arquivos estáticos.

## Comportamento

- O mapa salva até 12 nós e suas conexões em localStorage, na chave nolvya.landing.universe.v1. Os textos são inseridos como texto puro.
- Em computadores, é possível arrastar nós. Em **Conectar nós**, selecione dois nós ou arraste a linha entre eles. No celular, toque em dois nós. A lista acessível permite conectar, remover e desconectar pelo teclado.
- O cadastro e o login não recebem o conteúdo do mapa. A transferência para a conta fica para uma etapa futura.
- A prévia, a máquina do tempo e a jornada dos planos são exemplos locais. Não concedem benefícios nem iniciam compras.
- A preferência por movimento reduzido desativa a animação e a cena controlada pela rolagem. O conteúdo continua disponível.
- O foco dura 60 segundos e pode ser encerrado pelo botão ou por Esc.

## Verificação local

Os testes de interação são opcionais e usam Node.js 22 ou superior apenas no ambiente de desenvolvimento.

    npm ci --prefix tests/landing
    npm test --prefix tests/landing

Para testar o PHP real, sirva a pasta public com PHP 8.2+ e a configuração de ambiente já usada pelo projeto. Confira as rotas de login e cadastro em um ambiente de teste com banco configurado. O site não depende de Node.js em produção.
