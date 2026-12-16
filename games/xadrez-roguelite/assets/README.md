# Peças de referência

`pieces-reference.png` usa a folha de doze peças enviada pelo usuário, tratada para remover o fundo verde e manter os desenhos e sua disposição. A imagem é usada como atlas, sem substituir as peças por desenhos SVG.

Os recortes ficam em `../pieces.js`. A aplicação centraliza cada recorte em um buffer de 48 pixels e aplica pixelização somente durante a renderização dos sprites. Após a pixelização, `../sprite-outline.js` corrige pequenas falhas e adiciona um contorno escuro contínuo a cada peça. O arquivo do atlas continua em resolução alta, sem alteração.

`pillars-reference.png` foi criada para este jogo a partir da referência visual de colunas de mármore enviada pelo usuário. `../objects.js` recorta separadamente o pilar inteiro e o quebrado, preserva sua escala relativa e aplica pixelização e contorno. A posição lógica e o bloqueio são definidos pela base, independentemente da altura do desenho.

`pillars-fallen-reference.png` usa a imagem dos quatro pilares caídos enviada pelo usuário, tratada somente para retirar o fundo verde. `../objects.js` recorta cada orientação separadamente, aplica pixelização e contorno e encaixa o desenho nas duas casas de destino. O comprimento visível após o contorno é igual ao do pilar inteiro em pé, mantendo a escala por pixel e a proporção original de cada recorte.
