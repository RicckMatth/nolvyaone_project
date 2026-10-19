# Etapa 3 — XSS e validação de dados (primeira rodada)

## Mudanças
- `safeColor()` restringe cores de dados persistidos a `#RRGGBB` antes de interpolação em SVG e CSS inline.
- `safeSvgId()` restringe IDs usados em gradientes SVG a caracteres seguros.
- O backend rejeita campos `color` malformados em qualquer módulo, inclusive estruturas históricas e importadas.
- O backend rejeita chaves `__proto__`, `constructor` e `prototype` em objetos JSON aninhados para reduzir risco de prototype pollution ao serem processados pelo JavaScript.
- Adicionado teste CLI: `php tests/workspace_render_security.php`.

## Validação antes de integrar
1. Executar `php -l app/WorkspaceValidator.php` e `php tests/workspace_render_security.php`.
2. Criar, editar, exportar, importar e recarregar constelações e matérias com cores válidas.
3. Confirmar que um payload com cor malformada retorna 422 na API de salvamento e não persiste.
4. Conferir que gráficos SVG, gradientes, nós e cartões continuam renderizando corretamente em desktop e mobile.
5. Testar conteúdo HTML como texto em nomes, notas, descrições, tags, históricos e pesquisas; nenhuma marcação deve executar.
6. Auditar manualmente os demais `innerHTML`, `insertAdjacentHTML`, URLs e atributos dinâmicos antes de declarar o sistema protegido contra XSS.

## Limitações
Este patch é **defesa em profundidade**, não uma certificação de ausência de XSS. O frontend monolítico contém muitos sinks de HTML dinâmico que ainda precisam de revisão contextual. O backend valida formato, não remove HTML dos campos de texto: textos devem continuar sendo tratados como texto no frontend. Alterações não foram publicadas em produção nem executadas em navegador real.

A validação de cores `#RRGGBB` pode rejeitar dados legados que usavam cores nomeadas ou formatos diferentes. Fazer backup e executar teste de compatibilidade em staging antes de merge.
