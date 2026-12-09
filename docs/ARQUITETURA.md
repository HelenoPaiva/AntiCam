# Arquitetura e especificação

## Fluxo

`PDF local → PDF.js (canvas, geometria de texto e operadores de desenho) → máscaras espaciais → CMAT seletivo + texto literário → PDF rasterizado sem perdas`.

- `index.html`, `style.css`: interface responsiva em português.
- `app.mjs`: carregamento local dos recursos, parâmetros, leitura, prévia, progresso, cancelamento, exportação e relatório.
- `engine.mjs`: geometria e máscaras, corpus, amostragem da matriz, composição e escritor PDF.
- `assets/cmat-rgb.f32`: 300 × 300 × 3 valores Float32 little-endian, HWC, RGB, intervalo ±0,09. A matriz é repetida toroidalmente e amostrada por interpolação bilinear conforme a dimensão física escolhida.
- `assets/iliada_pt.txt`: corpus literário editável na interface.
- `tools/build.mjs`: empacotamento estático com PDF.js local.
- `.github/workflows/pages.yml`: publicação.

## Máscaras e composição

1. Renderizar a página sem rotação em DPI selecionado, preservando a rotação na página PDF de saída.
2. Estimar caixas de palavras e linhas pela transformação e largura dos runs de texto do PDF. Para um run com múltiplas palavras, estimar caixas com a proporção das larguras medidas pelo Canvas; não é uma segmentação exata de glifos.
3. Identificar regiões gráficas via operadores de desenho/imagem, protegendo suas caixas retangulares. Operadores complexos não suportados acionam preservação conservadora da página inteira. Aplicação desativável pelo usuário, com risco de alterar fundos dentro de imagens.
4. Expandir as caixas e os pixels não brancos pelo halo especificado. Máscara de texto original = caixas estimadas menos regiões gráficas. Máscara de texto distrator = branco quase puro fora de regiões protegidas, com halo em torno de tinta.
5. Preencher cada faixa horizontal em espaços contíguos livres, usando apenas palavras completas. As baselines do texto original têm prioridade. Se habilitado, incluir linhas nos espaços vazios.
6. Somar `255 × intensidade × CMAT` aos canais RGB somente dentro da máscara original e limitar a 0–255. Compor o distrator em cinza somente onde permitido, sem alterar seus pixels pelo CMAT. O contraste representa escurecimento em relação ao branco.
7. Comprimir os pixels RGB finais sem perdas por Flate e escrever um PDF novo com o tamanho físico de cada página e sua rotação. Não copiar objetos do PDF original.

## Decisões de produto

O mecanismo usa texto literário neutro e editável, não comandos para assistentes. Não há envio de arquivos a um serviço externo. O fluxo conservador prefere deixar páginas sem tratamento a alterar elementos gráficos não identificados. A aplicação de CMAT restrita às caixas e a amplificação da matriz são adaptações experimentais, não métodos validados pelos autores. A versão web tem diferenças de geometria em relação à versão Python (PDF.js vs PyMuPDF).

## Próximas etapas sugeridas

Validação em múltiplos navegadores, PDFs acadêmicos reais sem sigilo, tabelas e figuras; suporte explícito a documentos digitalizados; máscaras por glifo; testes pareados e cegos de leitura; avaliação de acessibilidade. Não publicar alegações de eficácia até haver resultados reproduzíveis.
