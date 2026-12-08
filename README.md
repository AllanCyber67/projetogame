# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página inicial e o endereço de Campo oferecem a escolha entre Cenário 1 (grama alta original) e Cenário 2 (grama curta e densa, com folhas de 12–28 cm e mais de quatro vezes a densidade próxima). Os acessos diretos são `games/novo-jogo/?cenario=1` e `?cenario=2`. Novos cenários podem ser adicionados ao catálogo em `scenarios.js`. A mansão continua separada. Em Campo, use WASD para andar, Shift para correr, Espaço para pular e clique na cena para controlar a câmera. **E** puxa um radar GPS na mão direita, com caixa metálica quadrada, apoio lateral e visor circular verde com anéis concêntricos e mira central. Ele permite andar, correr, pular e olhar normalmente. **Q** puxa um mecanismo alienígena com as duas mãos: anéis móveis, núcleo luminoso e empunhaduras. Enquanto ele estiver equipado ou sendo guardado, é possível andar devagar (1,55 m/s), com corrida e pulo bloqueados; a câmera continua livre. O clique esquerdo com o mecanismo equipado alterna dia e noite, com transição gradual de 12 segundos e tremor. Novos cliques aguardam o fim da transição atual. Equipar um aparelho guarda o outro para liberar as mãos. Esc guarda o aparelho. Em telas de toque, os botões E/Q fazem as mesmas ações; tocar a cena aciona o mecanismo.

O cenário tem uma escala de referência de 10 km de diâmetro, alcance visual de 12 km e movimento livre além dessa referência; a vegetação é reposicionada conforme o jogador avança. O campo permite caminhar livremente, com uma camada de vegetação distante que continua além das folhas individuais. A grama cede levemente à passagem, com curvatura menor e sem ficar deitada no chão. As folhas mais afastadas também reagem com menor intensidade. A recuperação começa quase imediatamente e devolve praticamente toda a postura em cerca de um segundo, com amortecimento suave. Correr mantém o caminho contínuo, e saltar não deixa uma nova abertura persistente no chão. O radar da mão direita mostra um visor circular verde com anéis e mira central: um ponto branco marca o jogador no centro, o mapa acompanha a posição e a direção reais, e um destino fixo em `(670, 360)` pisca em vermelho. Fora do alcance, o ponto fica na borda circular, preservando a direção. Um altar de pedra limpo fica exatamente nesse destino, a cerca de 333 m do início (aproximadamente 1 min 40 s andando normalmente, inclusive com o GPS aberto, seguindo em linha reta). O altar tem colisão e não dispara eventos ao chegar. A mansão não é carregada no aparelho.

No Cenário 2, um gazebo circular fica a cerca de 25 m do ponto inicial, à frente do jogador. A plataforma circular está elevada a 90 cm do chão, com seis degraus nas quatro direções. Ao redor das escadas há apenas grama, sem uma faixa externa de piso cinza. A arquitetura mantém oito colunas caneladas, arcos, cornijas e uma cúpula coberta por trepadeiras e hera pendente. O computador central repousa sobre um pilar de pedra com base circular, sem mesa ou cadeira. A até 12 m do centro, o pilar e o computador se viram lentamente na direção do jogador (até cerca de 24° por segundo), desacelerando ao se alinhar; fora desse alcance, mantêm a orientação. A construção, as colisões e a rotação por proximidade ficam em `gazebo.js`.

Perto do computador do gazebo e mirando no monitor, **E** prioriza a interação com o terminal em vez do GPS. A câmera se aproxima suavemente e enquadra quase toda a tela, enquanto o corpo e o suporte giratório ficam parados. A área de trabalho tem uma barra inferior cinza, sem Iniciar ou logotipo, com indicadores brancos, POR/PTB2, hora, data e notificações. Lixeira, macronet e CENTRAL.exe são ícones selecionáveis e arrastáveis. Ao soltar, eles se alinham a uma grade invisível, evitam células ocupadas e permanecem acima da barra; as posições ficam salvas localmente no navegador. O mouse controla um cursor confinado ao monitor, limitando apenas a ponta ativa ao último pixel, com o corpo da seta recortado nas bordas direita e inferior; com captura de mouse disponível, o movimento é relativo e responde imediatamente ao inverter a direção nas bordas. **Esc** ou **E** retorna à posição e à visão anteriores; fora da interação, E continua abrindo o GPS. O papel de parede recriado da referência fica em `assets/terminal-wallpaper.png`, é carregado localmente e aparece no monitor 3D.

A movimentação usa `character-controller.js`: corpo circular, passos de simulação de até 1/120 s, suporte sob toda a largura dos pés e varredura vertical para piso e teto. Escadas ajustam os pés em pequenos degraus e suavizam apenas a câmera. Ao sair da borda, a altura é preservada e a gravidade inicia a queda, sem expulsão lateral nem reajuste instantâneo da câmera. Há amortecimento ao aterrissar, tolerância curta para saltar ao sair da borda e memória breve de um novo comando de pulo antes de tocar o chão. O balanço de caminhada usa a distância realmente percorrida, inclusive ao encostar em obstáculos.

O castelo está desativado por `castleEnabled = false` em `game.js`, com a construção preservada em `castle.js`. A antiga restrição paradoxal está preservada em `world-motion.js`, sem ser aplicada ao movimento atual.

Os testes de trilha na grama, GPS, altar, transição noturna, movimento, limite arquivado, colisão e pulo rodam com `node --test games/novo-jogo/tests/*.test.mjs`.

O visual mistura 3D com 2D: cenário e aparelhos continuam tridimensionais, enquanto mãos e antebraços usam sprites pixel art com transparência, sombras simplificadas e poses ajustadas ao apoio de cada aparelho. O radar usa a mão de apoio em `games/novo-jogo/assets/radar-support-hand.png`, enquanto o mecanismo usa `hand-grip-pixel.png`; o encaixe e a amostragem sem suavização ficam em `pixel-hands.js`. A pose esquerda é espelhada para o mecanismo de duas mãos; as cores recebem um ajuste frio e escuro durante a noite.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.

As mãos têm uma silhueta menor, preservando o contato com os aparelhos. O conjunto de mão e item acompanha a câmera com um pequeno atraso amortecido: segue a visão para baixo e mantém a orientação no horizonte quando o jogador olha para cima. Esse movimento compartilhado fica em `viewmodel-follow.js`.
