# Etapa 11 — desempenho de grafo e linha do tempo

## Alteracoes
- O paint do grafo agora usa Map para obter relacionamento por ID, evitando um Array.find linear para cada aresta em cada atualizacao.
- O calculo da data inicial da linha do tempo agora percorre entidades e eventos iterativamente, evitando Math.min com spread de arrays grandes.
- Datas invalidas sao ignoradas ao calcular o inicio da linha do tempo.

## Complexidade
- Busca de arestas durante paint: antes O(E^2) no pior caso; agora O(E) para consulta e atualizacao das arestas, apos criacao do indice O(E).
- Data inicial: antes criava arrays intermediarios e espalhava argumentos; agora usa O(1) de memoria auxiliar para encontrar a data minima, sem contar a lista retornada por allEntities.

## Validacao pendente
- Executar CI de sintaxe e testes PHP.
- Testar grafo com centenas e milhares de entidades e relacionamentos; medir tempo por frame com Chrome Performance.
- Testar arraste, zoom, pinch e abertura de nos no desktop e mobile.
- Testar linha do tempo com datas invalidas, eventos vazios e workspaces extensos.
- Verificar consumo de memoria e event listeners apos alternar rotas repetidamente.
- Nenhum deploy em producao nesta etapa.
