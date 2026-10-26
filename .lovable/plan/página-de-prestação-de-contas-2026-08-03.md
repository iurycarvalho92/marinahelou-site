# Página de Prestação de Contas

Recriar a página `/prestacao-de-contas` com todo o conteúdo do site atual (2023, 2024 e 2025), no visual novo do site (faixas de cor, paleta oliva/terracota/rosa/creme, estrela e folhas), e tornar tudo editável no painel administrativo.

## O que a página vai ter

1. **Abertura** — título `#prestaçãodecontas`, foto da Marina e o texto de apresentação ("Democracia em movimento…").
2. **Números do mandato** — 4 contadores em cards modulares: Ofícios (441), Requerimentos de Informação (40), Projetos de Lei (69), Leis Sancionadas (11).
3. **Quatro eixos temáticos** — Infância, Adolescência, Meio Ambiente, Mulheres. Cada eixo tem:
   - ícone/ilustração, título e frase-manifesto, link para a categoria do blog;
   - navegação por ano (2025 / 2024 / 2023) e, dentro do ano, por trimestre (Jan–Mar, Abr–Jun, Jul–Set, Out–Dez);
   - os itens de cada trimestre com título, texto e imagem quando houver.
4. **Marina na mídia** — grade de matérias com veículo, título e link.
5. **Participação e diálogo** — todos os itens (Lei do Mar, laboratórios de orçamento, editais de emendas, plenárias de escuta, audiências etc.), com abas por ano.
6. **Fiscalização e articulação** — todas as reuniões, vistorias e agendas institucionais, com abas por ano.
7. **Transparência e economia de gabinete** — texto, gráfico da verba de gabinete e botão para o detalhamento na Alesp.
8. **Como vota deputada?** — bloco com foto e link.
9. **Agenda da Deputada** — mosaico de fotos com link para os álbuns no Flickr.
10. **Contato** — redes sociais, WhatsApp e foto de encerramento.

Cada eixo/seção fica em uma faixa de cor diferente para manter a divisão visual que o cliente pediu.

## Imagens

Baixo todas as imagens da página original (fotos, cards de campanha, ilustrações dos eixos, gráfico da verba) para o projeto, otimizadas, e uso as versões locais. Ícones puramente decorativos do Wix que não combinarem com a paleta são substituídos pelos ornamentos que já existem no site (folhas e estrela).

## Administração no painel

- Novas tabelas no banco: seções da página, eixos temáticos, itens (com ano, trimestre, título, texto, imagem, ordem), números do mandato, itens de mídia e itens de agenda.
- Migração inicial já com todo o conteúdo atual inserido, para a página nascer completa.
- Telas em `/admin/prestacao-de-contas`: editar os contadores, criar/editar/reordenar/apagar itens de cada eixo e seção, com upload de imagem. Mesmo padrão de acesso do blog (só admin).
- A página pública lê do banco.

## Detalhes técnicos

- Rota `src/routes/prestacao-de-contas.tsx` com `head()` próprio (title, description, og/twitter) e leitura via loader + `ensureQueryData`.
- Componentes novos: `AccountabilityCounters`, `ThemeAxis` (abas ano/trimestre), `ItemCard`, `MediaGrid`, `PhotoMosaic`.
- Dados via `createServerFn` em `src/lib/accountability.functions.ts`; leitura pública com política `SELECT` para `anon`, escrita restrita a admin via `has_role`, `GRANT`s na mesma migração.
- Imagens novas em `src/assets/prestacao-de-contas/`; imagens enviadas pelo painel vão para um bucket de storage.
- Link para a nova página no `Header` e no `Footer`.

## Observação

O conteúdo é extenso (mais de 100 itens e ~100 imagens). Vou construir em etapas: estrutura + banco + página pública com todo o conteúdo primeiro, depois o painel de edição.
