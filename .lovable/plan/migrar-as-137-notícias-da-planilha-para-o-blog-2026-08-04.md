# Migrar as 137 notícias da planilha para o blog

A planilha `marina_blog_migracao` tem tudo o que precisamos: aba **Posts** (metadados dos 137 textos), **Textos completos** (o conteúdo integral), **Imagens** (183 fotos, ainda hospedadas no site antigo), **Links** e **Temas** (13 temas com definição editorial). Vou importar esse acervo inteiro para o blog do site, com as fotos copiadas para o nosso servidor.

## O que vai acontecer

**1. Os 13 temas passam a ser as categorias do blog**

Os filtros do blog deixam de ser 4 e passam a ser os temas da planilha, exibindo só os que têm posts (11 dos 13 hoje). Os 4 posts que já estão no ar são reclassificados no tema equivalente, sem perder nada.

**2. Importação dos 137 posts**

Cada linha da planilha vira uma notícia publicada, com:

- Título, data de publicação e autor da planilha
- Tema principal como categoria e os temas secundários guardados para busca futura
- Resumo SEO como chamada do post
- Texto completo como corpo, dividido em parágrafos
- Endereço do post derivado do título (mantendo compatibilidade com o link original, que também fica registrado)

Posts sem texto completo ou duplicados são conferidos e reportados no final.

**3. Fotos copiadas para o nosso servidor**

Baixo as 183 imagens do site antigo, otimizo o peso (as originais têm 2–3 MB cada) e subo para o armazenamento do próprio site. A primeira imagem de cada post vira a capa; as demais ficam vinculadas ao post em ordem, para aparecerem ao longo do texto. Imagens marcadas como indisponíveis na planilha são listadas no relatório final.

**4. Painel administrativo atualizado**

O seletor de categoria em `/admin` passa a listar os 13 temas, e o editor ganha a gestão das imagens extras de cada post (ordem, legenda/texto alternativo). O blog público exibe as imagens do corpo do texto quando existirem.

**5. Sem dependência do Google Sheets em produção**

A importação é feita uma vez agora, por mim, com os dados já gravados no banco. O site não fica lendo a planilha em tempo real — assim ele não depende da planilha nem de cota de API. Se depois vocês quiserem um botão de "reimportar da planilha" no painel, isso é um passo separado.

## Detalhes técnicos

- Migração no banco: em `posts`, adicionar `secondary_themes text[]`, `source_url text`, `reading_minutes int`; nova tabela `post_images` (post_id, ordem, url, alt, papel) com leitura pública e escrita restrita a admin, mais GRANTs.
- `src/lib/posts.ts`: substituir `CATEGORIES`/`Category` pelos 13 temas e ajustar o mapa `GRADIENTS` para cores da paleta (oliva, terracota, salmão, vinho, azul-marinho, limão) — sem amarelo/dourado.
- Leitura da planilha via conector Google Sheets (`values:batchGet` em Posts, Textos completos, Imagens, Temas) num script de importação executado no sandbox.
- Imagens: download das URLs `static.wixstatic.com`, otimização com PIL (máx. ~1600px, qualidade 82) e upload para o bucket público `post-covers`; URLs finais gravadas em `posts.cover_url` e `post_images.url`.
- Inserção dos posts e imagens em lotes via ferramenta de dados (não migração), com deduplicação por `slug`.
- `src/routes/blog.tsx`: filtros gerados a partir das categorias presentes nos posts, com rolagem horizontal no mobile (11 filtros não cabem em linha).
- `src/routes/blog.$slug.tsx`: renderizar `post_images` (ordem > 1) intercaladas no corpo, com `alt` e `loading="lazy"`.
- `src/routes/_authenticated/admin.$id.tsx`: seletor com os novos temas + bloco de gestão de imagens extras.
