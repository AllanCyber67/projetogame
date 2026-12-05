# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém Campo, uma cena 3D em primeira pessoa com mato alto, céu azul e sol.

A página da raiz oferece os dois acessos. Em Campo, use WASD para andar, segure Shift para correr, Espaço (ou o botão de pulo) para saltar e clique na cena para controlar a câmera com o mouse. Esc libera o mouse. Quando a captura do mouse estiver indisponível, segure e arraste para olhar.

O castelo vazio fica no centro do campo e pode ser explorado pelo portão aberto. O jogador começa a sudeste, olhando para o castelo. Na periferia, a distância para fora se comprime gradualmente até um horizonte inalcançável, enquanto a vegetação continua passando; voltar em direção ao centro funciona normalmente. O mato se dobra durante a passagem e se recupera aos poucos.

Os testes de movimento, limite, colisão e pulo rodam com `node --test games/novo-jogo/tests/world-motion.test.mjs`.

Campo inclui Three.js 0.180.0 localmente em `games/novo-jogo/vendor/`, com a licença MIT. O jogo funciona sem depender de uma CDN.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
