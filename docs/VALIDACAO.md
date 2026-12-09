# Plano de validação

## Teste de instalação

1. Publique pelo workflow e abra a URL do site.
2. A interface deve informar que está pronta. Na aba Network do navegador, verifique que os recursos do aplicativo vêm do mesmo domínio e que nenhum PDF é enviado por rede.
3. Selecione `examples/Exemplo_Original.pdf`. Atualize a prévia e exporte. Abra o arquivo gerado em outro leitor de PDF.
4. Compare visualmente todas as páginas: texto, questões, figuras, rotação, tamanho físico. Veja o relatório e identifique qualquer página mantida sem camuflagem.
5. Teste intensidade zero, tamanho de fonte 4 e 14, contraste mínimo e máximo, texto personalizado, reposição da Ilíada, cancelamento e documento com várias páginas.
6. Em caso de página sem texto selecionável ou com geometria não suportada, confirme que o aplicativo alerta e a saída preserva a imagem da página.

## Avaliação experimental da proteção

Use documentos fictícios e não sigilosos, conteúdos inéditos e comparações pareadas. As condições de captura, iluminação e impressão devem ser equivalentes. Registre velocidade de leitura, compreensão, conforto visual, taxa de erro de caracteres e palavras, acurácia de respostas e proporção de páginas não tratadas. Teste câmeras reais e mais de um modelo de leitura. Não confunda erro de localização de caixas de texto com erro de transcrição ou impedimento de fraude.

## Limitações do port inicial

A lógica de composição e a exportação rasterizada podem ser testadas independentemente do leitor PDF.js. A geometria extraída de PDFs complexos deve ser validada na versão publicada; não se deve presumir paridade integral com a implementação Python. Verifique especialmente tabelas, imagens, PDFs anotados, caracteres especiais, páginas com CropBox não usual e rotação.

## Verificação de desenvolvimento desta entrega

- `npm run check`: sintaxe dos módulos JavaScript validada.
- Motor JavaScript executado no Chromium com a imagem renderizada de `Exemplo_Original.pdf` e geometria de referência extraída com PyMuPDF (não PDF.js), a 144 DPI: 109 caixas de palavras, 1.159 palavras literárias, 171.373 pixels modificados pelo CMAT, 276.210 pixels de distrator, zero pixels alterados nas caixas gráficas verificadas.
- Escritor PDF: arquivo de duas páginas aberto com PyMuPDF, tamanho A4 preservado, rotação de 90° na segunda página e ausência de camada de texto; primeira página renderizada e revisada visualmente.
- Bloqueio de rede no ambiente de desenvolvimento: dependência npm não pôde ser instalada; build real e integração com PDF.js no navegador ainda não foram executados. Valide estes pontos na primeira publicação. A interface e o workflow não foram testados no GitHub real.
