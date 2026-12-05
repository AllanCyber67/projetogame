# Jojo · A mansão

Protótipo web para celular e computador. Segure a cena e arraste como se estivesse puxando o corredor. Arraste para a esquerda para Jojo ir para a direita e vice-versa. A distância horizontal desde o início do gesto define a velocidade. Inverta o arrasto para trocar de direção imediatamente. Volte ao ponto inicial para parar ou solte para desacelerar até parar.

O corredor de teste tem 60 metros e a personagem começa no metro 2. As paredes nas duas extremidades bloqueiam o movimento. O indicador superior mostra a posição atual.

A aparição da criatura está temporariamente desativada.

## Rodar localmente

Na raiz do repositório, execute `python3 -m http.server 8000` e acesse `http://localhost:8000/games/mansao/`. O jogo usa HTML, CSS e JavaScript e funciona sem instalar dependências.

## Publicar na Vercel

Importe o repositório `AllanCyber67/projetogame` na Vercel. Use a raiz do repositório como diretório do projeto. A configuração em `vercel.json` publica os arquivos estáticos da raiz. Após a publicação, a Vercel fornece um endereço HTTPS que pode ser aberto no celular.
