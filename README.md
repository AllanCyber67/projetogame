# Projetogame

Os jogos ficam em diretórios independentes.

- `games/mansao/` contém Jojo · A mansão, com seus scripts, imagens e controles.
- `games/novo-jogo/` contém a tela inicial vazia para começar o novo jogo.

A página da raiz oferece os dois acessos.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e abra `http://localhost:8000/`.

## Publicar na Vercel

Importe `AllanCyber67/projetogame` e mantenha a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os jogos e a página inicial.
