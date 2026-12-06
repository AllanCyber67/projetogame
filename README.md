# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página da raiz oferece os dois acessos. Em Campo, use WASD para andar, Shift para correr, Espaço para pular e clique na cena para controlar a câmera. **Q** abre ou guarda um celular GPS na mão esquerda. **E** abre ou guarda outro celular na mão direita, com o ícone de sol. Os aparelhos são independentes e podem ficar abertos juntos; andar, correr, pular e olhar continuam livres. Com o celular direito aberto, o **botão esquerdo do mouse** ativa o sol, muda seu ícone para lua e inicia o pôr do sol com tremor. O GPS não possui esse comando. Esc guarda os dois. O botão de pulo foi removido da tela, e o botão direito não abre aparelhos. Em telas de toque, há dois botões discretos Q/E; tocar a cena com o celular direito aberto ativa o sol.

O cenário tem uma escala de referência de 10 km de diâmetro, alcance visual de 12 km e movimento livre além dessa referência; a vegetação é reposicionada conforme o jogador avança. O campo permite caminhar livremente, com uma camada de vegetação distante que continua além das folhas individuais. O mato se dobra durante a passagem e se recupera aos poucos. O celular da mão esquerda mostra um GPS verde simples: um ponto branco marca o jogador no centro, o mapa acompanha a posição e a direção reais, e um destino fixo em `(670, 360)` pisca em vermelho. Fora do mapa, o ponto fica na borda correta. Um altar de pedra limpo fica exatamente nesse destino, a cerca de 333 m do início (aproximadamente 1 min 40 s andando normalmente, inclusive com o GPS aberto, seguindo em linha reta). O altar tem colisão e não dispara eventos ao chegar. A mansão não é carregada no aparelho.

O castelo está desativado por `castleEnabled = false` em `game.js`, com a construção preservada em `castle.js`. A antiga restrição paradoxal está preservada em `world-motion.js`, sem ser aplicada ao movimento atual.

Os testes de GPS, altar, transição noturna, movimento, limite arquivado, colisão e pulo rodam com `node --test games/novo-jogo/tests/*.test.mjs`.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
