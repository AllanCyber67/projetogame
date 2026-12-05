# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página da raiz oferece os dois acessos. Em Campo, use WASD para andar, segure Shift para correr, Espaço (ou o botão de pulo) para saltar e clique na cena para controlar a câmera com o mouse. **E** levanta ou guarda o portátil; enquanto ele está aberto, é possível andar devagar e olhar livremente, sem correr ou pular. Ao levantar o aparelho, o olhar desce suavemente; mover o mouse cancela esse ajuste. Esc também guarda o aparelho e libera o mouse. Quando a captura do mouse estiver indisponível, segure e arraste para olhar. Em telas de toque, há um botão para o portátil.

O campo permite caminhar livremente, com uma camada de vegetação distante que continua além das folhas individuais. O mato se dobra durante a passagem e se recupera aos poucos. O portátil está sem cartucho, reservado para um jogo novo que ainda será definido; a mansão não é carregada nele.

O castelo está desativado por `castleEnabled = false` em `game.js`, com a construção preservada em `castle.js`. A antiga restrição paradoxal está preservada em `world-motion.js`, sem ser aplicada ao movimento atual.

Os testes de movimento, limite, colisão e pulo rodam com `node --test games/novo-jogo/tests/world-motion.test.mjs`.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
