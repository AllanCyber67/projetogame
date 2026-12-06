# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página da raiz oferece os dois acessos. Em Campo, use WASD para andar, Shift para correr, Espaço para pular e clique na cena para controlar a câmera. **E** puxa um rastreador GPS eletrônico na mão direita, com antena, bateria, seletores e visor retrô. Ele permite andar, correr, pular e olhar normalmente. **Q** puxa um mecanismo alienígena com as duas mãos: anéis móveis, núcleo luminoso e empunhaduras. Enquanto ele estiver equipado ou sendo guardado, é possível andar devagar (1,55 m/s), com corrida e pulo bloqueados; a câmera continua livre. O clique esquerdo com o mecanismo equipado alterna dia e noite, com transição gradual de 12 segundos e tremor. Novos cliques aguardam o fim da transição atual. Equipar um aparelho guarda o outro para liberar as mãos. Esc guarda o aparelho. Em telas de toque, os botões E/Q fazem as mesmas ações; tocar a cena aciona o mecanismo.

O cenário tem uma escala de referência de 10 km de diâmetro, alcance visual de 12 km e movimento livre além dessa referência; a vegetação é reposicionada conforme o jogador avança. O campo permite caminhar livremente, com uma camada de vegetação distante que continua além das folhas individuais. A grama se dobra para os dois lados da passagem, mantendo parte da altura e abrindo um caminho entre as folhas. As folhas mais afastadas também se curvam levemente, com a intensidade diminuindo gradualmente nas bordas. A abertura permanece por cerca de 2,5 segundos e depois se fecha gradualmente ao longo de 8 segundos. Correr mantém o caminho contínuo, e saltar não deixa uma nova abertura persistente no chão. O rastreador da mão direita mostra um GPS verde simples: um ponto branco marca o jogador no centro, o mapa acompanha a posição e a direção reais, e um destino fixo em `(670, 360)` pisca em vermelho. Fora do mapa, o ponto fica na borda correta. Um altar de pedra limpo fica exatamente nesse destino, a cerca de 333 m do início (aproximadamente 1 min 40 s andando normalmente, inclusive com o GPS aberto, seguindo em linha reta). O altar tem colisão e não dispara eventos ao chegar. A mansão não é carregada no aparelho.

O castelo está desativado por `castleEnabled = false` em `game.js`, com a construção preservada em `castle.js`. A antiga restrição paradoxal está preservada em `world-motion.js`, sem ser aplicada ao movimento atual.

Os testes de trilha na grama, GPS, altar, transição noturna, movimento, limite arquivado, colisão e pulo rodam com `node --test games/novo-jogo/tests/*.test.mjs`.

O visual mistura 3D com 2D: cenário e aparelhos continuam tridimensionais, enquanto mãos e antebraços usam sprites pixel art com transparência, sombras simplificadas e uma pegada fechada alinhada às alças. A arte está em `games/novo-jogo/assets/hand-grip-pixel.png`, e o encaixe e a amostragem sem suavização ficam em `pixel-hands.js`. A pose esquerda é espelhada para o mecanismo de duas mãos; as cores recebem um ajuste frio e escuro durante a noite.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
