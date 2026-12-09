# AntiCam Paper

**v0.28 — protótipo experimental para GitHub Pages.**

Aplicativo web que recebe um PDF, aplica a matriz CMAT seletivamente sobre as regiões do texto original, preenche espaços livres com texto literário e exporta uma cópia rasterizada. É o port para navegador da lógica da v0.27. Não precisa de Python, servidor de aplicação, conta ou chave de API para o usuário final.

## Publicar no GitHub (interface web)

1. Crie um repositório público, por exemplo `AntiCam`. Inicialize o branch `main`.
2. Extraia o ZIP e envie **o conteúdo da pasta** para a raiz do repositório, preservando subpastas. Use `Add file > Upload files`. Não envie o ZIP fechado. Confirme que `index.html`, `assets/`, `tools/`, `package.json` e os arquivos `.mjs` estão na raiz.
3. Confira se `.github/workflows/pages.yml` está presente. Se a interface de upload não incluir pastas ocultas, use `Add file > Create new file` e informe o nome `.github/workflows/pages.yml`; cole o conteúdo do arquivo do pacote. Faça o mesmo com `.gitignore` se desejar.
4. Em `Settings > Pages`, em **Build and deployment > Source**, selecione **GitHub Actions** (não `Deploy from a branch`).
5. Na aba `Actions`, abra **Publicar AntiCam no GitHub Pages** e execute `Run workflow` se não tiver iniciado automaticamente. Autorize a execução, se solicitado.
6. Após sucesso, o endereço aparecerá em `Settings > Pages` e no job `deploy`. Normalmente é `https://SEU-USUARIO.github.io/AntiCam/`.

O workflow baixa a versão fixada de PDF.js e publica as bibliotecas junto ao site, **no mesmo domínio**. O ZIP não contém `node_modules` nem as bibliotecas baixadas. O arquivo `index.html` sozinho não funciona aberto via `file://`, e publicar somente o branch sem executar o build não disponibilizará PDF.js.

## Usar

- Selecionar PDF (até 150 MB); escolher intensidade CMAT, tamanho do módulo, contraste e tamanho do texto distrator e margem da máscara. O valor inicial de contraste (43%) equivale aproximadamente ao cinza 145/255 da v0.27.
- O texto inicial é um trecho do Canto I da Ilíada, tradução de Odorico Mendes, em português. Pode ser substituído integralmente por texto próprio em qualquer idioma suportado pela fonte do sistema; a geometria de escrita RTL/vertical do documento original ainda não é suportada.
- Atualizar prévia e, após conferir, gerar e baixar o PDF. O texto literário flui ao longo de todo o documento na exportação. A prévia de uma página isolada começa o corpus do início.
- Conferir o relatório: páginas sem camada de texto ou com gráficos complexos não reconhecidos são rasterizadas sem camuflagem, em vez de arriscar cobrir conteúdo. O modo conservador preserva regiões de imagens e caminhos vetoriais detectados; não é garantia absoluta de integridade. Evite desativá-lo em documentos com figuras.
- Use `examples/Exemplo_Original.pdf` para começar. Não envie provas sigilosas antes de validar a instalação.

## Desenvolvimento local

Node.js 24 recomendado; Python 3 é opcional, apenas para servir arquivos em localhost.

```sh
npm install --ignore-scripts --no-audit --no-fund
npm run check
npm run build
npm run serve
```

Abra `http://localhost:8000`. O build copia os recursos estáticos e PDF.js para `_site/`. Não há backend.

## Limites e privacidade

Processamento local: `File.arrayBuffer()` lê o documento, PDF.js renderiza e extrai geometria, Canvas modifica pixels e um escritor PDF rasterizado com compressão Flate cria o resultado. Não há analytics, API ou upload; os recursos do aplicativo são carregados do próprio site. A política CSP impede conexões a domínios externos pelo aplicativo. O site ainda precisa ser carregado por HTTPS; a hospedagem pode registrar acessos ao site, não o PDF selecionado.

A saída perde texto selecionável, links, marcadores, acessibilidade, formulários, assinaturas digitais e metadados originais; não substitui o original. PDF protegido por senha não é aceito. A detecção geométrica de palavras e gráficos é aproximada. Páginas complexas, arquivos grandes e navegadores móveis podem demandar redução de DPI ou divisão do documento. É necessário um navegador recente com Canvas, módulos ES e CompressionStream. Processamento pode ser cancelado entre etapas, não instantaneamente durante um cálculo síncrono.

**Não há garantia de proteção contra fotografia, OCR, IA multimodal ou fraude.** A matriz foi treinada para detectores específicos; sua eficácia física e contra modelos atuais ainda não foi demonstrada. O distrator literário é conteúdo adicional, não uma instrução para um modelo. Qualquer uso em avaliação real requer validação de legibilidade, acessibilidade, igualdade entre candidatos e preservação de conteúdo. Consulte `docs/ARQUITETURA.md` e `docs/VALIDACAO.md`.

## Créditos

- CMAT: Ye X, Yu J, Li J, Zhao Y. *CMAT: A cross-model adversarial texture for scanned document privacy protection*. Applied Soft Computing. DOI: [10.1016/j.asoc.2025.114353](https://doi.org/10.1016/j.asoc.2025.114353). [Repositório original](https://github.com/LJungang/CMAT). Matriz de `results/parallel_weight_0213_1/parallel.pth`, convertida para Float32 RGB HWC little-endian, sem alteração numérica. Licença original Apache 2.0 incluída em `assets/CMAT_LICENSE.txt`.
- Ilíada, Homero, tradução de Odorico Mendes, domínio público. Trecho reutilizado do protótipo v0.27.
- PDF.js, Mozilla e colaboradores, Apache 2.0; licença incluída automaticamente no site pelo build.

A licença dos componentes de terceiros é independente. O autor do repositório deve escolher a licença para o código próprio antes de aceitar contribuições.
