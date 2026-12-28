# Universo visual do Nolvya One

A interface combina a experiência pública de partículas com os dois workspaces existentes. O login, o cadastro, as sessões, as permissões e as APIs PHP/MySQL continuam usando os mesmos endpoints e formatos. Nenhuma migração de banco é necessária.

## O que fica em cada lugar

- A demonstração pública guarda até seis nós no `localStorage` do navegador. Os nós não são importados para uma conta ao cadastrar.
- O workspace usa os registros existentes. Gestão pessoal organiza tarefas pela categoria da área e abre os formulários existentes para criar e editar.
- Aparência e cena visual são preferências locais do navegador. O modo claro/escuro do Pulse também usa a preferência já existente no espaço quando alterado.
- A prévia pública é uma demonstração identificada. Suas alterações são temporárias.

## Verificação da interface

Os testes usam uma fixture local com dados fictícios. Eles não autenticam em uma conta real nem substituem os testes PHP/MySQL de produção.

Requisitos opcionais para os testes de navegador são Python 3, Node.js e Playwright com Chromium.

```sh
npm install --prefix /tmp/nolvya-ui-test playwright
/tmp/nolvya-ui-test/node_modules/.bin/playwright install chromium
python3 tests/universe_ui_fixture.py
```

Em outro terminal, na raiz do projeto

```sh
NODE_PATH=/tmp/nolvya-ui-test/node_modules node tests/universe_ui.cjs
```

Para usar um Chromium já instalado, defina `NOLVYA_CHROMIUM_PATH`. A porta padrão é 8765. Para alterar, defina `NOLVYA_TEST_PORT` nos dois terminais.

Os testes cobrem a página pública, a prévia, os dois modos do workspace, temas, cenas, ferramentas rápidas, criação de tarefa e navegação, em 360 e 1440 pixels. A verificação de login e cadastro confere a renderização do formulário da fixture. A autenticação real continua dependendo do servidor PHP e do banco configurado.
