# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página da raiz oferece os dois acessos. Em Campo, use WASD para andar, Shift para correr, Espaço para pular e clique na cena para controlar a câmera. O **botão direito** abre ou guarda o portátil; com ele aberto, é possível andar devagar e olhar livremente, sem correr ou pular. **E** alterna o modo de interação com a tela: o jogador para, a câmera fica bloqueada e o cursor vira um ponto branco. Clique no sol no canto superior direito para escurecer a tela, trocar o ícone para lua e iniciar um tremor com pôr do sol gradual de 12 segundos. A noite permanece após guardar o aparelho. E sai da interação; Esc sai desse modo primeiro e depois guarda o aparelho. Q fica reservado, sem ação por enquanto. Em telas de toque, os botões do aparelho e de interação fazem as mesmas ações. Quando a captura do mouse estiver indisponível, segure e arraste para olhar fora da interação.

O cenário tem uma escala de referência de 10 km de diâmetro, alcance visual de 12 km e movimento livre além dessa referência; a vegetação é reposicionada conforme o jogador avança. O campo permite caminhar livremente, com uma camada de vegetação distante que continua além das folhas individuais. O mato se dobra durante a passagem e se recupera aos poucos. O portátil mostra um GPS verde simples: um ponto branco marca o jogador no centro, o mapa acompanha a posição e a direção reais, e um destino fixo em `(670, 360)` pisca em vermelho. Fora do mapa, o ponto fica na borda correta. Um altar de pedra limpo fica exatamente nesse destino, a cerca de 333 m do início (aproximadamente 1 min 40 s andando normalmente, ou 3 min 35 s com o portátil aberto, seguindo em linha reta). O altar tem colisão e não dispara eventos ao chegar. A mansão não é carregada no aparelho.

O castelo está desativado por `castleEnabled = false` em `game.js`, com a construção preservada em `castle.js`. A antiga restrição paradoxal está preservada em `world-motion.js`, sem ser aplicada ao movimento atual.

Os testes de GPS, altar, transição noturna, movimento, limite arquivado, colisão e pulo rodam com `node --test games/novo-jogo/tests/*.test.mjs`.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
