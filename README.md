# Animações

## Monjolo

Animação 3D de 37 s: alguém atravessa o Viaduto Santa Tereza à noite, sobe a avenida
Assis Chateaubriand até o condomínio e a câmera sobe até a vista aérea das torres.

Tudo é desenhado por código (three.js). Nenhuma foto entra no vídeo; as fotos serviram
só de referência para proporção e posição dos prédios.

Precisa de Node e do Google Chrome.

| Comando | O que faz |
|---|---|
| `npm install` | instala as dependências |
| `npm run render` | gera `saida/monjolo-v3.mp4` e a cópia leve `monjolo-v3-leve.mp4` (leva uns 25 min) |
| `npm run quadros -- 2 9.5 24` | salva só esses segundos em `saida/quadros/` |
| `npm run ver` | abre um endereço local para ver em tempo real |

Onde mexer: `src/roteiro.js` (tempos, câmera, título), `src/cena.js` (prédios e cidade),
`src/personagem.js` (roupa e caminhada), `src/audio.js` (trilha e passos).

`src/base.js` tem a luz dos postes e o chão molhado; `src/malha.js` monta o corpo e a roupa. O código da versão 2 está em `versoes/v2/`.

## Versão interativa

`npm run interativo` gera `saida/site`, com cada música em um arquivo à parte, e `saida/monjolo-interativo.html`: um arquivo só, que abre com dois cliques
no navegador e pode ser hospedado como site estático (renomeie para `index.html`).
O código está em `src/jogo.js` (controles, colisão, câmera), `src/som.js` (som ao vivo) e
`src/jogo.html` (tela). `src/motor.js` é o motor de imagem dividido com o vídeo.
Abrir com `#painel` no fim do endereço mostra o tempo por quadro e a resolução.
`node scripts/testar-interativo.mjs <pasta>` joga sozinho e salva telas.

Só a versão interativa tem os skatistas e a pessoa no arco (`src/vida.js`) e o cruzamento com a Rua Sapucaí e a
Rua Itambé (`src/ruas.js`). O site fica no Netlify; para atualizar, envie todos os arquivos de `saida/site` na tela Deploys.

`src/vizinhos.js` monta os prédios reais em volta do Monjolo, da esquina da Sapucaí até a Avenida Francisco Sales.
As plantas foram medidas na foto de satélite e as fachadas seguem o Street View de dezembro de 2022.
As alturas, o miolo das quadras e tudo depois da Francisco Sales são aproximados.

### Controles da versão interativa

| Tecla | A pé | De skate |
|---|---|---|
| Setas | andam | dão a direção |
| W, A, D | andam | W segue em frente; A dá uma remada (impulso curto); D não faz nada |
| S | tira o skate da mochila | guarda o skate |
| Espaço | não faz nada | pula |
| E | sobe no arco ou fala com alguém, quando estiver perto | a mesma coisa |
| Q | olha para trás | a mesma coisa |
| N | troca a música: Virada, Alegria, Épica, Arcade, Samba, Bossa, Festa ou desligada | a mesma coisa |
| 1, 2, 3 | escolhem a resposta na conversa | a mesma coisa |

Em cima do arco a visão é em primeira pessoa: W anda, A e D corrigem o equilíbrio, e quem sai da linha cai e recomeça no pé do arco.
No celular, os mesmos comandos aparecem como botões.

### A sala do 18º andar

Quem passa pela porta do prédio sobe de elevador até a sala, em primeira pessoa (`src/casa.js`). O botão "Ver da janela" da tela inicial vai direto.

Ao lado da sala há um quarto com um computador. Sentar nele abre uma tela com músicas do YouTube (`src/computador.js`):

- a lista fica em `LISTA`, no começo do arquivo; para trocar uma música, basta o código que vem depois de `v=` no endereço do vídeo;
- quem visita pode colar outro link, que fica guardado só no navegador dessa pessoa;
- nada é carregado do YouTube antes de alguém escolher uma música, e o player é desligado ao levantar;
- a música de fundo para quando a do YouTube começa, e só volta pelo menu;
- alguns vídeos, como os de gravadora, recusam tocar em `localhost` e no arquivo aberto com dois cliques. No site publicado eles tocam.
W, A, S e D andam, as setas dos lados viram a cabeça, arrastar olha em volta, a roda do mouse (ou dois dedos) aproxima e L apaga a luz.
A posição e o tamanho das janelas seguem a fachada; a planta, os móveis e o lado do apartamento são inventados.
`versoes/interativo-3/` guarda o código anterior à sala.

### Virada de ano

`src/festa.js` tem os fogos, os enfeites do viaduto, a gente de branco e as moças que olham e soltam um coração.
`src/missao.js` tem a missão da cerveja: a voz do vendedor guia até ele na Sapucaí, a conversa define o preço, e a latinha é bebida em seis goles.
Cada gole aumenta a tontura, que entorta o caminho e passa pouco mais de um minuto depois do último.
A Rua Sapucaí agora é aberta para andar até o palco (`src/ruas.js`).

`src/centro.js` monta o começo da avenida, no Centro: as torres do conjunto Sulacap e Sul América, o residencial da esquina e o prédio de vidro.
Posições vindas do OpenStreetMap (© colaboradores do OpenStreetMap); alturas e fachadas aproximadas pelo Street View de abril de 2024.
O contorno do Parque Municipal, em `src/base.js`, também vem do mapa.
`versoes/interativo-4/` guarda o código anterior à virada.

As músicas são escritas em `src/composicoes.js` e gravadas em `src/musicas` com `npm run musicas` (usa o Chrome e o `afconvert` do macOS). Virada usa a melodia tradicional "Auld Lang Syne" e Alegria usa o "Hino à Alegria", de Beethoven, ambas em domínio público; as outras são originais. "Tocar minha música", no menu, usa um arquivo de áudio da pessoa, guardado só no navegador dela (`src/minhamusica.js`).

O site publicado registra as visitas (`src/visita.js`): ao sair, a página manda um resumo do passeio para os formulários do Netlify, que anota também o IP. A tela inicial avisa. Para testar sem registrar, abra o endereço com `#semregistro`.
