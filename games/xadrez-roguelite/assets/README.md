# Peças de referência

`pieces-reference.png` usa a folha de doze peças enviada pelo usuário, tratada para remover o fundo verde e manter os desenhos e sua disposição. A imagem é usada como atlas, sem substituir as peças por desenhos SVG.

Os recortes ficam em `../pieces.js`. A aplicação centraliza cada recorte em um buffer de 48 pixels e aplica pixelização somente durante a renderização dos sprites. O arquivo do atlas continua em resolução alta.
