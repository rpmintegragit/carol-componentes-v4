# V4 · referências refeitas em 7 produtos Carol pelo catálogo 01/2027 · 02/01/2027 · v4.8.2

- **Listas de referências refeitas** (autorizado pelo Ramon em 02/01/2027): na importação de 2026 as tabelas destes produtos viraram referências quebradas (linhas de cabeçalho como "Rolamento" e "D1 g6", e pedaços de outros produtos da mesma página). Agora cada um tem as referências certas do catálogo técnico Carol 01/2027, a tabela de medidas completa e o desenho da página em 300 dpi:
  - mancais **UCPA 200** (página 7, 12 referências, UCPA 202 a UCPA 213), **UCT 200** (página 8, 12) e **UCFL 200** (página 9, 17): código completo (rolamento + mancal), eixo, dimensões e capacidade de carga dinâmica e estática. As famílias vizinhas das mesmas páginas (UCP 200, UCF 200 e UCFC 200), que a importação tinha misturado nesses produtos, ficaram de fora: não têm produto próprio no site;
  - **olhal DIN 580 / DIN 582** (página 24, OLH 06 a OLH 36, com a carga em kg); saíram os pedaços dos quadros DIN 912, DIN 916, DIN 7991 e DIN 906 da mesma página;
  - **pinos elásticos DIN 1481** (página 19, 14 diâmetros nominais de 1,5 a 16, com s, d1, tolerância, Rcis e os comprimentos disponíveis de cada um);
  - **pinos extratores DIN 1530 tipo A** (página 22, 16 diâmetros, D2, K, R e os comprimentos C disponíveis marcados com ✓);
  - **punções DIN 9861 tipo D** (página 23, 75 diâmetros de 1 a 16, com D2, K, R, tolerâncias e os comprimentos L de 70, 100 e 130); saíram as linhas do DIN 7379 da mesma página.
  - as marcas ✓ do DIN 1481 e do DIN 1530 são desenho no PDF: foram lidas na imagem da página, célula por célula, e conferidas com a página. Onde a referência continuou com o mesmo nome, o id foi mantido.
- A aba "Dados técnicos" desses 7 produtos e dos anéis DIN 471 e DIN 472 mostrava a tabela quebrada da importação antiga: saiu. A tabela certa está em "Medidas disponíveis". O catálogo ficou 59 KB menor (1,69 MB).

# V4 · tabela de medidas nos anéis DIN 471 e DIN 472 e limite do catálogo · 02/01/2027 · v4.8.1

- **Anéis de retenção preenchidos pelo catálogo técnico Carol 01/2027** (páginas 13 e 14, texto do PDF): DIN 471 para eixos (144 referências), DIN 472 para furos (143) e o produto novo das gestoras "Anéis Elásticos para Eixo DIN 471" (47), com os grupos "Anel de retenção para eixo/furo" e "Ranhura" (d1, e, d3, Tol. d3, a máx, b, d5 mín, d2, Tol. d2, m, t) e o desenho da página em 300 dpi. Os atributos antigos dessas medidas, gravados sem nome na importação de 2026, deram lugar às cotas com o nome certo (o "Dados técnicos" melhora junto).
- **Limite do catálogo de 1,8 MB para 1,95 MB** na gravação inteira e na parcial: com as tabelas de medidas, o catálogo chegou a 1,75 MB e sobrariam só 45 KB para cadastrar produtos. O D1 aceita até 2 MB por registro; quando passar de 1,85 MB, o caminho é dividir o catálogo em mais de um registro.

# V4 · tabela de medidas com desenho técnico e 503 ao publicar as peças da abertura · 02/01/2027 · v4.8.0

- **Tabela de medidas na aba "Medidas disponíveis" (pedido das gestoras em vídeo, 02/01/2027)**. Antes a aba só listava as referências, com peso e dimensões de envio "Sob consulta"; as cotas técnicas ficavam numa foto pequena da galeria. Agora a aba mostra o desenho técnico grande e nítido (com zoom: ajustado à tela e, num toque, em tamanho real) e, embaixo, uma linha por referência com as cotas do desenho (D, L, L1...). Clicar na linha seleciona a medida para a cotação. Cabeçalho e coluna da referência ficam fixos ao rolar; no celular a tabela rola de lado sem a página sair da tela (`app/product-measures.tsx`, `app/measures.css`).
  - dado novo no produto, `measures` (colunas, unidade, desenho, fonte e observação), e o valor de cada cota nos atributos da medida com o mesmo nome da coluna; o servidor confere tudo (`build/catalog-api.ts`, até 40 colunas). Produtos sem tabela continuam como antes;
  - **admin**: no produto, a seção "Tabela de medidas" é uma grade no estilo planilha (`app/admin-measures.tsx`): renomear, mover e apagar colunas (o nome muda em todas as referências), agrupar colunas, incluir e apagar referências, colar um bloco copiado do Excel (preenche a partir da célula) e Enter para descer. O desenho sai de uma foto do produto ou de um envio no tamanho original;
  - **os 49 produtos Merkbak já vêm preenchidos**: 296 das 308 referências com as cotas do catálogo Merkbak 2026 (texto do PDF do fabricante, sem OCR, conferido com as tabelas das fotos do site) e 49 desenhos recortados do PDF em 300 dpi, sem a tabela (3,3 MB em WebP). As 12 referências que não aparecem em nenhuma tabela do fabricante ficaram em branco para a equipe conferir. As fotos antigas das tabelas continuam na galeria, para a conferência;
  - importar pelo Excel passou a manter fornecedor, documentos, vídeos, dados técnicos e a tabela de medidas de cada produto (antes a carga refazia o produto só com as colunas da planilha).
- **Correção do 503 que voltou na noite de 01/01 (vista pelas gestoras ao publicar "Peças da abertura")**: entre 19h06 e 20h01, 18 chamadas do admin (gravar configurações e enviar imagem) foram derrubadas pelo limite de 10 ms de CPU do plano gratuito.
  - o Worker do domínio não leva mais a cópia do catálogo inicial de 1,5 MB, que servia só para instalar um banco vazio: cada instância nova da Cloudflare gastava uns 80 ms de CPU só para partir. O código publicado caiu de 3,4 MB para 60 KB, e a partida, de 80 ms para 2 ms. O catálogo inicial continua disponível para quem instala banco novo (`opts.seed`, usado pelo Worker antigo de avaliação);
  - gravar as configurações não lê mais os produtos quando o admin manda tudo completo (sempre manda): de 13 para 6 ms na primeira chamada, com as configurações gravadas idênticas às da versão anterior;
  - a leitura do catálogo (site e admin) fica no cache da Cloudflare por revisão: só a primeira leitura de cada revisão busca os 1,6 MB no banco, e salvar muda a revisão e o endereço no cache.

# V4 · salvar produto sem mandar o catálogo inteiro · 01/01/2027 · v4.7.2

- **Salvar, incluir e excluir produto no admin ficam leves** (o último ponto pesado para o plano gratuito da Cloudflare, depois da 4.7.1). Antes, cada produto salvo reenviava os 231 produtos (1,6 MB), e o servidor lia, validava e regravava tudo (uns 37 ms de CPU, com limite de 10 ms). Agora o admin compara com o catálogo publicado e manda só o que mudou (`lib/catalog-diff.ts`, até 40 produtos), e o D1 troca cada produto no lugar (`build/catalog-patch.ts`, rota PATCH), com as mesmas regras do catálogo inteiro: id e endereço únicos, até 5.000 produtos, 20.000 medidas e 1,8 MB, revisão conferida e cópia de segurança antes, na mesma transação.
  - mudança de ordem e cargas grandes (importação do Excel) seguem mandando o catálogo inteiro, como antes; se a troca parcial falhar por outro motivo que não conflito, validação ou login, o admin tenta o catálogo inteiro;
  - testado contra a gravação inteira com a cópia real do banco (editar, incluir, excluir, 12 destaques, troca de endereço entre dois produtos): o catálogo gravado sai idêntico. Bloqueios conferidos: endereço repetido, código que já existe, revisão velha, produto sem nome e mais de 40 trocas;
  - no admin real (build de produção num servidor local com a cópia do banco): salvar um produto mandou 60 KB em vez de 1,6 MB, excluir mandou 51 bytes, os outros produtos ficaram iguais e o login com a senha antiga passou para o formato novo.

# V4 · API leve para o plano gratuito da Cloudflare · 01/01/2027 · v4.7.1

- **Correção (visto pelas gestoras: "Serviço indisponível no momento (código 503)" ao entrar no admin, em dois computadores)**. O plano gratuito de Workers dá 10 ms de CPU por chamada, e a API gastava de 30 a 60 ms em qualquer rota: toda chamada convertia o catálogo embutido no código (1,5 MB), tentava gravá-lo no D1 e lia e convertia duas vezes o catálogo publicado (1,6 MB). Com o uso do admin a partir das 14h22, a Cloudflare começou a derrubar chamadas ("exceededResources"), e o navegador recebia a página de erro 503 da Cloudflare.
  - o catálogo só é lido nas rotas que precisam dele; a revisão e a contagem de produtos vêm de uma consulta leve, e as migrações de instalação só rodam quando se aplicam;
  - `/api/catalog` e a leitura do catálogo no admin devolvem o texto guardado direto, sem converter (mesmo conteúdo);
  - a cotação (nome das peças) e a gravação das configurações (valores padrão) pedem ao D1 só os campos que usam, sem o catálogo inteiro. Configurações gravadas ficam idênticas às da versão anterior;
  - senha do admin: PBKDF2 de 10 mil iterações (formato `p10000$sal:hash`) em vez de 100 mil (uns 25 ms). O hash antigo continua aceito e é trocado pelo novo no primeiro login certo; o limite de 5 tentativas erradas a cada 15 minutos por IP continua.
- Medido com a cópia real do banco: rotas leves de 30 a 36 ms para uns 4,5 ms, catálogo público de 46 para 17 ms e login de 54 para 12 ms (nos dois casos contando o banco simulado; no domínio o trabalho do D1 fica fora da CPU do Worker). Gravar o catálogo inteiro pelo admin continua pesado (uns 37 ms: ler os 1,6 MB enviados, validar e gravar).

# V4 · catálogo técnico edição 01/2027 · 01/01/2027 · v4.7.0

- **Catálogo novo no site**: "Baixar catálogo completo", "Abrir em outra aba" e o catálogo aberto pelos quadros e pelos produtos passam a usar a edição 01/2027 enviada pelas gestoras (`public/downloads/catalogo-carol-componentes.pdf`, 50 páginas, 10,8 MB, arquivo idêntico ao recebido, SHA-256 `a7c51fa6…81f75f2`). O endereço do PDF continua o mesmo, então links já compartilhados seguem funcionando.
- **Páginas conferidas no PDF novo**: comparando o texto página a página, as tabelas são as mesmas da edição anterior (99 a 100% dos códigos iguais) e cada página ficou 3 números antes (antiga 6 a 51 = nova 3 a 48). Saíram a capa, o índice e a lista de clientes antigos e as páginas de solda a frio, químicos, usinagem e fluidos (antigas 52 a 59).
  - quadros do catálogo técnico: Rolamentos e mancais 3, Fixação e retenção 13, Ferramentaria 20, Grampos e fechos 31, Elementos de máquinas 41 (antes 6, 16, 23, 34 e 44);
  - os 16 produtos que abrem a página da própria tabela (rolamentos, mancais, porcas KM, anéis de retenção, molas prato, arruelas, pinos, punções e parafusos olhal) apontam para a página nova, no link e nos textos que citam a página ("Página 16" virou "Página 13"). A nota "extraída do catálogo histórico de 60 páginas" virou "do catálogo técnico Carol Componentes, edição 01/2027". Produtos que citam catálogos de fornecedor (Vibra-Stop) não mudaram;
  - legenda "PDF · 50 páginas · Tabelas técnicas por família".
- **Domínio**: as mesmas trocas foram gravadas nas configurações e no catálogo publicados (pela rota do admin, com a cópia de segurança do servidor e arquivo de rollback), preservando os produtos que as gestoras já cadastraram.

# V4 · rodapé sem sobreposição · 01/01/2027 · v4.6.3

- No fim da página, o botão flutuante do WhatsApp cobria parte da linha de crédito no computador: o rodapé ganhou espaço embaixo. No celular, "Feito por" ficou alinhado com "RPM Integra" (a regra geral dos spans do rodapé dava margem a eles). Conferido medindo em 390, 1024 e 1440 px e no iPhone 13.

# V4 · catálogo técnico no celular · 01/01/2027 · v4.6.2

- **Correção (visto pelo Ramon no iPhone)**: na seção "Detalhes que ajudam a decidir", os 3 primeiros quadros ficavam espremidos lado a lado no celular, com os títulos quebrados e encavalados. A regra da última fileira do desktop (`span 3`) tinha seletor mais forte que a do celular e, numa grade de 2 colunas, criava colunas extras. Agora o celular mostra 1 quadro por fileira e o tablet 2 (o último na largura toda), e o desktop segue com 3 + 2 (`app/v45.css`). Conferido medindo a posição de cada quadro em 320, 390, 768, 1024 e 1440 px e no WebKit do iPhone 13 e do iPhone SE.

# V4 · rodapé da RPM Integra, segurança e auditoria · 01/01/2027 · v4.6.1

- **Rodapé**: "Feito por RPM Integra · ramon@rpmintegra.com.br · WhatsApp", discreto (12 px, cor suave). O Gmail pessoal saiu do site publicado.
- **Segurança**:
  - política de conteúdo (CSP) básica em todas as páginas (`frame-ancestors`, `base-uri`, `object-src` e `form-action`, sem mexer em scripts ou estilos);
  - o destinatário das cotações por e-mail, recurso desligado enquanto não houver conta de envio, virou a variável `EMAIL_TO`, com padrão vendas@carolcomponentes.com.br, em vez de um endereço pessoal fixo no código.
- **Auditoria no domínio (01/01/2027)**: larguras de 320 a 1920 px, busca, peça, seleção para cotação, comparação, contato até o WhatsApp comercial, catálogo técnico, 404, todas as abas do admin e entrada e saída, no computador e no iPhone. Segurança: 11 rotas do admin sem login dão 401, origem de fora dá 403, cabeçalhos completos, admin fora do Google e nenhum segredo no código publicado. Nenhum defeito funcional encontrado, além da correção da 4.5.1.

# V4 · travas de cobrança do R2 e rolamento no admin · 01/01/2027 · v4.6.0

- **Travas para a conta nunca ser cobrada** (`build/r2-quota.ts`). A Cloudflare não tem limite de gasto para o R2, então o site bloqueia sozinho a 80% de cada cota da faixa grátis: 8 GB guardados, 800 mil gravações e 8 milhões de leituras por mês. Com o bloqueio ligado, o admin recusa novos envios com uma mensagem clara para as gestoras; se o motivo for leituras, os arquivos fora do cache também param. As leituras passam pelo cache da Cloudflare (só a primeira visita de cada região lê o R2), e endereço inventado não chega ao R2. O estado fica em `cc_state` (`r2_uso`, `r2_bloqueio`, `r2:<chave>`), sem mudar o banco. Há também a rota `/api/manage/r2`, só com login.
- **Vigia do servidor** (`Github/scripts/carol_r2_vigia.py`, de hora em hora): lê o uso oficial da Cloudflare, avisa o Ramon por e-mail a partir de 50% e bloqueia em 80%. Também avisa quando o site bloqueia, se o vigia falhar e antes de o token vencer. Na Cloudflare, um alerta de gasto a partir de US$ 0,01 manda e-mail direto.
- **Rolamento no admin** (`app/admin-bearing.tsx`): em destaque na entrada (painel azul ao lado do login, com a frase da Carol; no celular, faixa no topo) e no cartão de boas-vindas do Início. O Início mostra também o espaço usado pelas fotos e PDFs enviados, ou o aviso de envio pausado.

# V4 · R2 ligado e correção da gravação do catálogo · 01/01/2027 · v4.5.1

- **R2 ligado** (commit 75d7e99): o Ramon ativou o plano gratuito do R2 na conta da RPM Integra; bucket `carol-componentes-arquivos`. Fotos e PDFs enviados pelo admin ficam guardados e aparecem para todos os visitantes.
- **Correção: gravar o catálogo pelo admin cortava dados que já existiam** (`build/catalog-api.ts`). A limpeza do servidor guardava no máximo 10 fotos por produto e cortava o código e o rótulo das medidas em 250 caracteres e as células de tabela em 300. Na primeira gravação, 15 produtos com 11 a 45 fotos perderam as extras (121 fotos) e um produto teve textos longos encurtados. Os limites agora ficam acima dos dados reais (60 fotos e 600 caracteres), e o catálogo do domínio foi restaurado da cópia feita antes do teste, com 0 diferença de conteúdo.
- **Teste real no domínio**: foram publicadas pelo admin a peça 2 do topo, a foto de um produto marcado para a página inicial, o PDF do catálogo e o PDF da Vibra-Stop, cada um trocado pelo mesmo arquivo original. Um visitante novo viu as quatro trocas no computador e no iPhone, e os PDFs baixados eram idênticos. Depois as configurações e o catálogo voltaram a ser iguais aos de antes, e os arquivos de teste saíram do R2.
- O admin continua aceitando no máximo 10 fotos ao adicionar. Nos 15 produtos que já passam disso, só dá para adicionar depois de remover fotos (comportamento anterior, sem perda de dados).

# V4 · Catálogo técnico editável, busca nova, rolamento no topo e famílias por grupo do menu · 31/12/2026 · v4.5.0

Pedidos do Ramon (31/12/2026), na V4 (vão para a V5 com cherry-pick):

1. **Catálogo técnico** (aba nova "Catálogo técnico" do admin, `app/admin-technical.tsx`): a seção "Detalhes que ajudam a decidir" da página inicial passou a ser editada vendo a seção como no site. Clique no quadro para editar título, descrição e a página do PDF que ele abre; arrastar e soltar (ou setas) para mudar a ordem; "Aparece no site" esconde sem apagar; "Ver a página" abre o PDF na página do quadro, como o visitante vê; quadro novo; textos da seção (frase pequena, título com quebra de linha, texto de apoio, texto do botão e observação); "Voltar ao padrão do site". **Químicos industriais saiu** dos quadros, inclusive das configurações salvas antes desta versão. A grade do site fecha certinho com qualquer quantidade de quadros (`app/v45.css`). Na aba Catálogo PDF, o quadro antigo de páginas virou um atalho para a aba nova.
2. **Busca nova** (`lib/search.ts`, `app/search-box.tsx`), sobre o catálogo que está no ar (antes usava só o arquivo do projeto e não via o que o admin edita). Palavra inteira, nunca pedaço do meio: "anel" não casa mais com "pAINEL" (era por isso que apareciam cabos e puxadores). Plural e singular do português (anel/anéis, mancal/mancais, coxim/coxins, amortecedor/amortecedores), sem acento e sem maiúscula, palavra da mesma família (nivelar/nivelador), começo de palavra enquanto digita, erro de digitação com letra trocada, invertida ou faltando ("rolamneto", "rolameto", "aenl"), escrita pelo som ("xaveta", "parafuzo", "calso", "massaneta", "cochim"), sinônimos do ramo (seeger, circlip, rolimã, belleville, alicate de pressão e outros), códigos e medidas como bloco com ou sem traço e espaço ("kf010", "kf-010 db", "m8", "e-020", "m10x70", "6205") e trechos de outros campos (família, marca, material, acabamento, aplicação, norma, resumo, descrição). Ordem por relevância (nome e código valem mais; palavra rara vale mais; exato antes de aproximado). Lista do topo com linhas e famílias que combinam (inclusive linha ainda sem peças, como Chavetas), peças com o trecho encontrado destacado, "Mostrando resultados para…" quando corrige, aviso quando nenhuma peça tem todas as palavras, ajuda da equipe quando não acha nada, teclado e leitor de tela. Peça achada pelo código abre já na medida. No catálogo, nomes com o que foi buscado destacado e sugestões no "nada encontrado". 52 buscas reais conferidas automaticamente. **Corrigido também**: a lista de sugestões do topo aparecia por baixo do botão "Explorar componentes" e com os nomes em branco sobre branco; o campo tinha um contorno branco por dentro.
3. **Rolamento no lugar da engrenagem** do fundo do topo (`app/hero-bearing.tsx`): desenho técnico em linhas finas 3D de um rolamento 6205 com corte mostrando esferas e gaiola (desenhado em código, sem imagem de banco e sem foto gerada). Movimento com a cinemática de rolamento: anel interno gira, gaiola e esferas a ~40% dele, cada esfera gira em torno do próprio eixo; inclina com o mouse, acelera com a rolagem, para fora da tela e com movimento reduzido. No celular e no tablet fica à direita do título.
4. **Famílias por grupo do menu** (aba Linhas do menu reescrita, `app/admin-lines.tsx`): cada grupo da faixa azul agora guarda as famílias que pertencem a ele (todas as peças da família aparecem no grupo, inclusive as cadastradas depois) e as peças avulsas. Prévia do menu como no site, ordem das famílias escolhida (antes era alfabética), adicionar família com busca, criar família nova, tirar família, ver as peças de cada família, "Trazer a família inteira" a partir das avulsas, adicionar peça avulsa e mostrar as peças que não estão em nenhum grupo. As contas do site usam as peças resolvidas (`resolveLines` em `lib/site-settings.ts`); os grupos ficaram com exatamente as mesmas peças de antes. Na ficha do produto, a linha que vem pela família aparece marcada "pela família". Na aba Famílias, mudar a família de uma peça acompanha os grupos; família vinculada renomeada por inteiro leva o vínculo junto; o Desfazer volta os grupos como estavam.
5. **Domínio** (commit 6b46fb1): endereço principal com www (`scripts/build-producao.mjs`), D1 criado na conta Cloudflare da RPM Integra e R2 desligado até a conta ter cartão (`wrangler.producao.jsonc`).

Validação: `npx tsc --noEmit`; lint sem erro novo; `npm run build:pages`, `npm run build` e `npm run build:producao` sem erro, trava de marca aprovada; 52 buscas reais com resultado esperado; Playwright na prévia: admin (Catálogo técnico, Linhas do menu com famílias, avulsas, família nova, ordem e publicação; ficha do produto "pela família"; famílias pela tela e pela planilha; peças da abertura; marcas, linhas, horário e textos) e site (menu na ordem nova, quadros, busca, rolamento) sem erro de console; de 320 a 1920 px sem rolagem lateral; WebKit (Safari) no iPhone 13 e no Mac; movimento reduzido com o rolamento parado.

# V4 · Volta ao conteúdo validado da 4.3.0; novidades da 4.4 na V5 · 31/12/2026 · v4.3.1

Pedido do Ramon (31/12/2026): a V4 fica com o que as gestoras já validaram e as três novidades da 4.4 passam para um projeto separado, a V5, para serem avaliadas sem mexer na V4.

- A 4.4.0 e a 4.4.1 (página do catálogo com um toque que acompanha o PDF, "Qual peça aguenta?", etiqueta de reposição com QR Code e os botões Ver e Testar do admin) foram desfeitas com `git revert` dos commits 8f1f8e5 e 208d8c0, sem apagar histórico e sem push forçado. O código voltou a ser o da 4.3.0 (commit bc6172b), arquivo por arquivo, inclusive as dependências (saíram pdfjs-dist e uqr).
- As novidades continuam publicadas na V5: https://rpmintegragit.github.io/carol-componentes-v5/ (repositório `rpmintegragit/carol-componentes-v5`, versão 5.0.0).
- Ficou na V4 só a correção da galeria, que é defeito e não novidade: nos produtos com dezenas de fotos (ex.: grampo KF-010 com 45 fotos) a fila de miniaturas esticava a coluna da foto para 3.684 px; a foto saía gigante e cortada e o "Salvar componente" ficava fora da tela (`app/v4.css`).
- Pedido que valha para as duas versões entra aqui e vai para a V5 com cherry-pick. Nunca fazer merge da V4 na V5: o revert apagaria as novidades de lá.

Validação: `npx tsc --noEmit`; `npm run build:pages`, `npm run build` e `npm run build:producao` sem erro, trava de marca aprovada, nenhum arquivo do pdf.js no pacote; Playwright na prévia: testes da 4.1 à 4.3 (site e admin, famílias pela tela e pela planilha, peças da abertura) sem erro; "Fonte documental" de novo em texto (Página 18), sem botão da página, sem calculadora, sem etiqueta, `#carga` e `?repor=` ignorados, quadros "Consultar tabelas" abrindo o PDF na janela da 4.3.0; KF-010 com a coluna da foto em 602 px a 1440 px e 354 px no iPhone (sem a correção, 3.684 px); de 320 a 1920 px sem rolagem lateral; nenhum erro de console.

# V4 · Peças da abertura pelo admin, famílias em massa, marca única e preparação do domínio · 30/12/2026 · v4.3.0

Pedidos do Ramon e das gestoras (30/12/2026), aplicados só na V4:

1. **Peças da abertura pelo admin** (aba nova "Peças da abertura", `app/admin-hero.tsx`). As três peças que giram no topo agora vêm das configurações do site (`hero.pieces` em `lib/site-settings.ts`); sem nada salvo, valem as três originais. Cada peça pode ser trocada enviando uma imagem (botão ou arrastar e soltar) ou escolhendo a foto de qualquer produto do catálogo. A imagem passa pelo mesmo tratamento das peças originais (`lib/hero-image.ts`, no navegador): fundo branco removido a partir das bordas com borda suave, opção de limpar o fundo dos furos, recorte da peça, quadro quadrado de até 1.200 px com a peça ocupando 90% e WebP com transparência. Escala no centro, escala no anel e área de clique são calculadas sozinhas, então a animação continua igual com qualquer imagem. Travas: formato (JPG, PNG, WebP), arquivo até 15 MB, peça com menos de 600 px no lado maior bloqueada, fundo que não sai bloqueado, ficha técnica, tabela, texto ou várias peças soltas bloqueadas (contagem de partes; medido no catálogo: fotos dão 1 parte, fichas 13 a 24), páginas do catálogo e fotos pequenas bloqueadas já na escolha, avisos para resolução abaixo de 1.000 px, peça encostada na borda, peça muito comprida e muito branco depois do recorte. Conferência antes de usar, com a peça no azul do site e o laudo. Campos de palavra em destaque, legenda, produto aberto no clique e ajuste fino de tamanho (80% a 120%); prévia com a animação real (`HeroOrbit`, o mesmo componente do site); orientações de como ter o melhor resultado. No site, imagem que não carregar volta sozinha para a peça original daquela posição.
2. **Nome antigo trocado por Carol Componentes** em todo o site: 16 produtos (endereços sem o prefixo antigo, "Fonte documental: Catálogo Técnico Carol Componentes, Página N", títulos de documentos, notas técnicas, resumo e origem), links para o site antigo trocados pelo catálogo PDF da Carol na mesma página, pasta de imagens renomeada para `public/images/products/carol-componentes/` e a seção de redes sociais que já estava fora do site (com link antigo) removida do código. Imagens das páginas do catálogo (OCR das 16 páginas) e os PDFs (texto e metadados) conferidos: nenhuma citação. Proteção para o que vier depois: `lib/brand.ts` limpa textos, endereços e links no admin (catálogo, configurações, Excel, planilha de famílias), no Worker e na coleta de catálogo (`scripts/catalog-publish-harvest.mjs`); `scripts/clean-old-brand.mjs` limpa o catálogo do projeto; `scripts/check-brand-dist.mjs` faz o build falhar se o nome antigo aparecer em qualquer arquivo publicado. O histórico da coleta (`data/harvest`, fora do site) continua com a origem original, para rastreabilidade.
3. **Famílias em massa** (aba nova "Famílias", `app/admin-families.tsx`, regras em `lib/families.ts`): classificar na tela (marcar produtos na coluna da esquerda e mandar com a setinha para a família da direita, menu "Mover para", arrastar e soltar no computador, criar família nova, desfazer por produto) ou pela planilha Excel (`lib/families-excel.ts`): modelo com exemplos reais, planilha com todos os produtos e a família de hoje, lista de famílias com seleção na célula e aba de instruções; conferência antes de aplicar (muda, sem mudança, família nova, com problema), com sugestão para erro de digitação, código de medida aceito, repetidos e linhas em branco tratados e download das linhas com problema. Opção de atualizar as linhas do menu junto. Publicação com cópia de segurança e botão Desfazer.
4. **Preparação do domínio carolcomponentes.com.br** (`docs/PUBLICACAO-DOMINIO.md`): Worker de produção com site e API no mesmo endereço (`worker/producao.ts`, `wrangler.producao.jsonc`, D1 e R2), build do domínio (`npm run build:producao`, base `/`, endereço oficial no sitemap e nos links canônicos, `_headers` de segurança e cache), gerador do acesso do admin sem expor a senha (`scripts/gerar-acesso-admin.mjs`), comandos de banco e publicação, domínio na lista de origens da API e workflow do Pages lendo base e endereço de variáveis do repositório. Testado localmente com `wrangler dev` (login, peças, famílias, visitante novo vendo as mudanças, produto, 404, cabeçalhos).
5. **Correções encontradas no teste do Worker**: endereços de fotos e arquivos enviados passam a ser relativos (`/api/media/...`, válidos no domínio, no www e no endereço de teste); o validador do catálogo aceita esses endereços e os caminhos com prefixo do GitHub Pages (antes trocaria as fotos pelo aviso de foto pendente); pedidos da mesma origem sempre aceitos pela API.

Validação: `npx tsc --noEmit`; lint sem erro nos arquivos novos; `npm run build:pages`, `npm run build` e `npm run build:producao` sem erro, com a trava de marca aprovada (e reprovando um arquivo de teste com o nome antigo); Playwright no admin (travas de resolução, fundo e ficha técnica, foto real, PNG transparente, foto do catálogo, publicação e o site girando com as peças novas; famílias na tela, arrastar e soltar, planilha com todos os casos, criação de família, desfazer) sem erro de console; admin em 390, 820 e 1024 px sem rolagem lateral; Worker de produção local de ponta a ponta.

# V4 — Faixa das linhas legível no iPhone — 29/12/2026 — v4.2.1

- No iPhone a faixa das linhas aparecia cinza-clara com as letras quase invisíveis (aviso do Ramon pelo celular). Causa: o desfoque (backdrop-filter) do cabeçalho; no iOS ele corta o que fica fora da caixa do cabeçalho, e no celular a faixa fica logo abaixo dela. O mesmo corte afetaria o menu do celular e o painel das linhas no Safari.
- Correção: cabeçalho com fundo azul sólido, sem desfoque e sem recorte; a lista das linhas também tem fundo próprio. A trava contra rolagem lateral saiu do hero e foi para o main.
- Validação: WebKit (motor do Safari) com perfil de iPhone 13 e de computador, faixa azul, menu e painel abrindo; Chromium de 320 a 1920 px sem rolagem lateral nem erro de console.

# V4 — Topo e hero azuis no visual da referência das gestoras — 29/12/2026 — v4.2.0

Pedido das gestoras (imagem de referência, 29/12/2026): "fundo azul, letras brancas e destaques em laranja", o mais próximo possível da referência, com animação fluida e profissional.

- **Hero novo** (`app/hero.tsx` + `app/hero.css`, no lugar do antigo hero de movement.tsx): fundo azul-marinho com luzes, engrenagem e linhas de luz; título branco com a barra laranja e a palavra em laranja; busca, "Explorar componentes" (laranja), "Catálogo técnico" e "Atendimento próximo" como na referência. As três peças reais (Flexionar no centro, Nivelar no alto, Amortecer embaixo) ficam em volta de um anel laranja e azul.
- **Movimento**: entrada coreografada (linhas do título subindo, anel, peças, legendas); a cada 6,5 s as peças trocam de lugar girando em volta do anel (a do alto entra no centro em espiral, a do centro sai para baixo e a de baixo sobe pelo arco laranja), com ângulos acumulados para girar sempre no mesmo sentido; flutuação leve, luz correndo pelo anel e pela linha laranja, engrenagem girando devagar, parallax com o mouse e com a rolagem. Só transform, opacity e variáveis CSS (@property). Para com o mouse em cima, com foco, com a aba oculta e com o hero fora da tela; com "reduzir movimento" fica tudo parado.
- **Topo azul** (`app/v4-tema.css`): cabeçalho, faixa das linhas e menu do celular em azul-marinho com letras brancas; logotipo em branco e laranja (`public/images/brand/carol-symbol-light.png`, recolorido do símbolo oficial) com a barra laranja embaixo; WhatsApp em botão contornado; contador da seleção em laranja.
- **Fonte**: Montserrat (`public/fonts/montserrat-latin-var.woff2`, variável 400–800, 38 KB, pré-carregada) no topo, no hero e nos títulos das seções, a mesma linha geométrica do logotipo oficial. Textos corridos seguem em Source Sans e os nomes de produto em Barlow.
- **Destaques em laranja** no site inteiro (variável --yellow agora #f39a16) e **rodapé azul** com o logotipo claro (`public/images/brand/carol-logo-light.png`).
- **Admin**: na aba Textos do site, a palavra entre asteriscos fica em laranja (padrão `Conectando\n*peças*,\nsoluções\ne indústrias.`); a prévia mostra o hero azul.
- Botão flutuante do WhatsApp escondido no começo da página inicial em telas a partir de 641 px (o topo já mostra o WhatsApp); aparece depois de 420 px de rolagem.
- Limpeza: 133 regras do hero antigo removidas de movement.css (página inteira idêntica pixel a pixel em 1440 e 390 px antes e depois).

Validação: `npx tsc --noEmit`, `npm run build:pages` e `npm run build` sem erro; Playwright de 320 a 1920 px sem rolagem lateral nem erro de console; troca das peças e entrada conferidas quadro a quadro; movimento reduzido; fluxo do admin (PDF do catálogo, marca nova, linha, horário, frase com duas palavras em laranja) refletindo no site.

# V4 — Linhas de produtos no topo e site mantido pelo admin — 29/12/2026 — v4.1.0

Pedidos das gestoras da Carol (WhatsApp de 29/12/2026), todos aplicados só na V4:

1. **Linhas de produtos fixas na horizontal** abaixo do cabeçalho (8 linhas: Rolamentos, Mancais e Buchas · Terminais de Rótulas e Rótulas · Anéis e Pinos Elásticos · Linha para Ferramentarias · Chavetas · Grampos de Fixação e Fechos · Amortecedores de Impacto · Termoplásticos e Termofixos). Ao passar o mouse abre um painel com as famílias da linha e, passando por cada família, as peças com foto; clique filtra o catálogo pela linha ou pela família. Celular e tablet: faixa com rolagem lateral, toque abre o painel, linhas também no menu; no celular a faixa some ao descer a página e volta ao subir. Divisão inicial: 228 produtos distribuídos (Terminais de Rótulas e Chavetas ainda sem peças cadastradas: mostram convite para consulta). A seção do fim da página passou a "Todas as linhas e famílias" na mesma organização. `lib/family-groups.ts` (agrupamento antigo) removido.
2. **Catálogo PDF pelo admin**: arquivo, capa, legenda e páginas dos quadros técnicos editáveis. Capa 01/2027 enviada pelas gestoras já aplicada (`public/images/catalog/capa-catalogo-2027.webp`); o PDF continua o de 60 páginas até elas enviarem o novo.
3. **Horário**: segunda a quinta 08h–12h · 13h–17h30; sexta 08h–12h · 13h–17h (site e dados estruturados para o Google).
4. **Marcas**: o clique abre o catálogo PDF da marca, não mais o site do fabricante; marcas, logos e PDFs mantidos pelo admin, com cadastro de marcas novas; carrossel parado e centralizado quando todas cabem, em movimento quando passam da largura. Kifix configurada com o catálogo 2026 de distribuidor Carol (`public/downloads/suppliers/kifix/2026/`, registrado em `data/harvest/supplier-documents.json`).
5. **Topo**: sem o item "Produtos"; logo e letras maiores; telefone e e-mail ao lado do botão WhatsApp, que mostra o número. Em telas menores telefone e e-mail vão para a faixa escura do topo e para o menu.

Admin reorganizado em abas (ver docs/ADMINISTRACAO.md). Também: link morto "Nas redes" do rodapé trocado por "Onde estamos" e "Marcas e catálogos"; endereço, telefone, mapa, WhatsApp das cotações, frase do início e linha do tempo passam a vir das configurações.

Validação: `npx tsc --noEmit`, `npm run build:pages` e `npm run build` sem erro; Playwright em 390, 768, 1024, 1200, 1280, 1366 e 1440 px sem rolagem lateral nem erro de console; fluxo completo no admin (trocar PDF do catálogo, cadastrar marca com logo e PDF, incluir peça numa linha, mudar horário, editar produto com linha) refletindo no site, inclusive na aba já aberta.

# V4 — Projeto separado, cópia idêntica da V2 v2.10.3 — 29/12/2026 — v4.0.0

- Criada a partir do commit e0a8927 da V2 (v2.10.3), com todo o histórico, conteúdo, catálogo (228 produtos / 2.362 referências) e funções iguais.
- Repositório próprio `rpmintegragit/carol-componentes-v4`, publicado no GitHub Pages em https://rpmintegragit.github.io/carol-componentes-v4/ pelo mesmo workflow (push na main).
- Única diferença de código: endereço base `/carol-componentes-v4/` (vite.pages.config.ts, generate-seo.mjs, preview-pages.mjs), nome e versão do pacote e nome do workflow. O admin de demonstração guarda os dados separados por endereço, então não se mistura com a V2 nem com a V3.
- V2, V3 e V4 são independentes: correção feita numa não vai para as outras sozinha.

# V2 — Barra de comparação legível — 15/12/2026 — v2.10.3

- O texto "N peças selecionadas" e o botão de fechar da barra de comparação saíam em azul-escuro sobre o fundo marinho (ilegíveis). Agora em branco. Validação: cor medida no navegador (texto e botões rgb 255,255,255), build:pages e build (Worker) OK.

# V2 — Administração funcionando no GitHub Pages e mensagens em português — 15/12/2026 — v2.10.2

- **/admin entra no Pages**: o servidor antigo (Worker no chatgpt.site) recusa o endereço rpmintegragit.github.io por CORS, e o login mostrava "Failed to fetch". No build estático as rotas /api/* agora rodam no próprio navegador (lib/static-backend.ts, IndexedDB separado por endereço de publicação): login de demonstração (usuário admin, senha simples definida pelo Ramon para o site modelo), catálogo com revisão e cópias de segurança, fotos, contatos recebidos, e-mail formatado, Excel e botão Restaurar catálogo original. O site aberto no mesmo navegador mostra as alterações. Publicar o Pages com VITE_CAROL_API_ORIGIN volta a usar um servidor real.
- **Voltar ao site** e o nome Carol Componentes do cabeçalho do admin levavam para a raiz rpmintegragit.github.io (404): o endereço era deduzido por uma expressão fixa que não reconhecia /carol-componentes-v2/. Agora vem do próprio caminho da página.
- **Erros técnicos em inglês viram português** (lib/friendly-error.ts): falha de rede, tempo esgotado, resposta inesperada, armazenamento cheio, planilha inválida, imagem ilegível e bloqueio do navegador; balões nativos de validação (campo obrigatório, mínimo de caracteres etc.) também em português; falha ao carregar uma parte da página mostra aviso com botão Recarregar.
- Caminhos de imagem da API reconhecem qualquer publicação /carol-componentes(-vN)/ e usam a base do build.
- Validação: tsc 0 erros, build:pages e build (Worker) OK, Playwright com navegador em inglês: balão "Preencha este campo.", senha errada, login, 228 produtos, edição refletida no site, restauração, Voltar ao site e link do cabeçalho em /carol-componentes-v2/, 0 erros de console.

# V2 — Correções do celular e resiliência do formulário — 13/11/2026 — v2.10.1

- **Vitrine do hero centralizada no círculo em todas as larguras** (posições em px espelhando as órbitas por breakpoint, desvio 0px medido em 320/390/560/800/1120/1440) e peças ~15% maiores; `overflow-x:clip` no hero como proteção.
- **Consulta de CNPJ com fallback direto ao OpenCNPJ** quando o servidor de apoio não responde (a origem nova do GitHub Pages não está na lista de CORS do Worker antigo) — testado ao vivo com cadastro real.
- **Formulário nunca mais trava com "Load failed"**: o link do WhatsApp é montado no próprio navegador; se o registro interno estiver fora do ar, o cliente segue para o WhatsApp mesmo assim (erros de validação reais do servidor continuam sendo exibidos).
- Validação: tsc 0 erros, build OK, Playwright 9/9 (centragem, scroll, CNPJ fallback, submit com servidor derrubado).

# V2 — Busca inteligente e vitrine viva no hero — 13/11/2026 — v2.10.0

- **Busca com tolerância**: nova camada de busca (lib/search.ts) que mantém os resultados exatos no topo e acrescenta plural/singular, sinônimos do vocabulário industrial (manopla→manípulo, sapata→pé nivelador, parabolt→chumbador etc.) e erro de digitação (distância 1–2 em palavras longas: "rolamente", "vertcal"). Aplicada na busca do topo e no filtro do catálogo; consulta vazia e ordenações preservadas.
- **Hero novo**: o manípulo que girava no hover deu lugar a uma vitrine com as três peças (Amortecedor Tradicional com Chapa, Mola Flex 2 Chapas, PNA Pé Nivelador) em revezamento automático a cada 6 s com crossfade suave, flutuação leve e inclinação 3D sutil ao mouse; as duas peças fora do palco viram seletores laterais com os verbos Amortecer/Flexionar/Nivelar; rótulo técnico acompanha a peça ativa. Pausa no hover, ordem inicial aleatória, respeita redução de movimento.
- **Imagens do hero com transparência real** (public/images/hero/, 22–32 KB cada) geradas por scripts/generate-hero-alpha.py (flood-fill do fundo a partir das bordas) — elimina o truque de blend que falhava dentro de perspective.
- Validação: tsc 0 erros, build:pages OK, Playwright 12/12 (vitrine + 6 consultas com typo/sinônimo/plural + exato no topo), mobile sem scroll lateral.

# V2 — Identidade comercial e navegação por famílias — 12/11/2026 — v2.9.0

- Slogan novo no hero: "Conectando peças, soluções e indústrias." + subtítulo oficial.
- Menu "Produtos" (antes "Componentes") com mega menu de famílias no hover (desktop), agrupado em 5 grupos editoriais (lib/family-groups.ts); clique filtra o catálogo.
- Filtro de fornecedor removido da barra lateral; Quimatic removida das marcas; carrossel de marcas movido para o fim da página; nova seção "Todas as famílias" (app/families-index.tsx) antes dele.
- Linha do tempo com os textos oficiais do cliente (1984, 1994, 2007, 2026).
- Removidas as seções de redes sociais e de formas de pagamento; horário atualizado (seg–qui 08h–12h·13h–18h, sex até 17h).
- Texto pré-preenchido do WhatsApp sem dados do cliente (CNPJ/telefone/nome ficam só no registro interno) — montado no cliente e também corrigido na rota do Worker.
- Ícones trocados entre "Cotar este componente" e "Comparar".
- SEO/divulgação: JSON-LD de negócio local (endereço, telefone, horários) na home; Google Analytics/Ads opcional via env CAROL_GA_ID (sem ID, nenhum rastreador).
- Preview local agora serve index.html de subpastas (igual ao GitHub Pages).
- Validação: tsc 0 erros, build:pages OK, bateria Playwright 24/24 (desktop e 390px; formulário com interceptação confirmando WhatsApp sem dados pessoais).

# V2 — Performance, SEO e mobile (RPM Integra) — 12/11/2026 — v2.8.0

## Peso de página, imagens e fontes
- **Imagens de produto otimizadas**: gerados 2.212 arquivos WebP (`.thumb.webp` 480px para cards e `.large.webp` 1400px para a galeria) por `scripts/generate-webp.py` (idempotente; originais preservados). Novo componente `app/pic.tsx` serve a variante correta com fallback automático ao original. Primeira carga da home caiu de ~5,4 MB para menos de 1 MB em rede real.
- **Fontes em WOFF2**: os 9 arquivos TTF (Barlow e Source Sans) ganharam versão .woff2 (~70% menores), com `src` em cascata woff2→ttf e preload dos dois pesos principais em `static/index.html`.
- **Code-split do catálogo**: `static/client.tsx` agora carrega a experiência via `lazy()`; o bundle inicial do Pages caiu para ~62 KB gzip e o catálogo chega como chunk separado.

## SEO (GitHub Pages / Cloudflare Pages)
- **228 páginas estáticas por produto** em `produto/<slug>/index.html` (HTTP 200) com título próprio, meta description, canonical, Open Graph com foto e JSON-LD Product (sem preço, conforme regra do projeto). Geradas por `scripts/generate-seo.mjs`, encadeado no `build:pages`.
- **sitemap.xml (229 URLs), robots.txt e Open Graph na home.** Origem configurável por `CAROL_SITE_ORIGIN` (padrão rpmintegragit.github.io) para a migração futura de domínio.

## Mobile e vitrine
- **Eliminado o scroll horizontal** em 320/390/768/1024/1440 px. Causas corrigidas: carrossel de marcas sem clip (`.brand-window`), grid do catálogo sem `min-width:0` (um `<select>` ditava 826px de largura mínima), faixa de filtros sem rolagem própria e paginação sem quebra de linha.
- **Scans de tabela de catálogo** (arquivos `pagina-N`) agora são exibidos como documento (fundo branco, `object-fit:contain`) via `data-doc`, sem inventar fotos — regra do projeto preservada.
- **"Preço sob consulta" repetido** nos cards deu lugar ao aviso discreto "Cotação pelo WhatsApp" (`.quote-hint`); a página do produto mantém o texto completo.
- **Botão flutuante do WhatsApp** vira disco compacto no celular e deixa de cobrir conteúdo.

## Validação e limites
- `npx tsc --noEmit`, `npm run build:pages` e `npm run build` (Worker) com 0 erros; teste em navegador real (Playwright) nas 5 larguras e na página de produto pré-renderizada.
- Limites: as páginas estáticas de produto dependem do `build:pages`; o zoom da galeria continua servindo o arquivo original em resolução máxima; nada foi alterado na V1 nem nos dados do catálogo.

# V2 — Catálogo preparado para reconstrução — 19/10/2026

## Inversão de filtros (Fornecedor no topo), padronização integral de famílias e mitigação de cache Pages — 20/10/2026

- **Inversão da ordem de filtros laterais**: O filtro de **Fornecedor** foi reposicionado no topo da barra lateral, vindo antes do filtro de **Famílias**, facilitando a navegação direta por fabricante oficial (Vibra-Stop, Merkbak, Kifix, HCH, Seeger-Orbis e Padrão DIN).
- **Escopo dinâmico e reativo de famílias**: A lista de famílias agora é recalculada dinamicamente conforme o fornecedor selecionado. Ao selecionar Merkbak, por exemplo, o menu exibe imediatamente suas 16 famílias funcionais e contagens exatas (`Todas de Merkbak (49)`, `Alavancas (2)`, `Botões (2)`, `Cabos (13)`, `Knobs (5)`, `Volantes (6)`, etc.). Ao selecionar "Todos os fornecedores", consolida as famílias de todo o catálogo.
- **Padronização total de famílias (228 produtos)**: Todas as categorias de produtos de `data/catalog.json` foram auditadas e normalizadas por família funcional:
  - *Merkbak (49 produtos)*: Alinhado 100% às 16 famílias técnicas da V1 e catálogo oficial (Alavancas, Botões, Buchas para rolamento, Cabos, Chaves de Fecho, Dobradiças, Engrenagens, Esferas de Baquelite, Knobs, Maçanetas, Manípulos, Manivelas, Pés Niveladores, Puxadores, Visores de Óleo, Volantes).
  - *Kifix (98 produtos)*: Removido rótulo genérico de lançamentos; distribuído em famílias funcionais de fixação mecânica (Grampos verticais, horizontais, pneumáticos, tensores, torpedo, C e sargentos, alicates de fixação, posicionadores, ponteiras, mesas de solda, etc.).
  - *Vibra-Stop (65 produtos)*: Organizado por tipo antivibratório (Amortecedores de mola, borracha, batentes industriais, coxins amortecedores, calços/ventosas/arruelas, bases e pendurais HVAC).
  - *Normas Mecânicas (16 produtos)*: Famílias de Rolamentos de esferas (HCH), Mancais industriais, Anéis de retenção (Seeger-Orbis), Molas prato e Normas DIN.
- **Proteção do catálogo no GitHub Pages**: Evitada sobrescrita do catálogo estático de 228 produtos por chamadas à API remota caso a base do Worker ainda não tenha sido sincronizada.
- **Testes automatizados e compilação**: Validados localmente com 0 erros em `npx tsc --noEmit`, `npm run build:pages` e teste E2E Playwright de layout e reatividade de filtros.

## Catálogo V2 100% coletado, reconciliado e unificado — 20/10/2026

- **Coleta e publicação total**: 228 produtos e 2.362 referências técnicas ativas em data/catalog.json, sem preços, prazos ou estoques de terceiros.
- **Vibra-Stop**: 65 produtos e 405 variantes 100% coletados e confrontados com os catálogos edição 2026 (catalogo-de-produtos.pdf e catalogo-molas-site-ago-2026.pdf). A regra de Ramon foi aplicada integralmente (PDF prevalece sobre o site, com reconciliação documentada em data/harvest/reconciliations/vibra-stop-2026.json).
- **Merkbak**: Todas as 18 categorias concluídas (50 produtos coletados com fotos de alta resolução, abas técnicas de material/aplicação/acabamento e medidas).
- **Kifix**: Todas as 29 famílias concluídas (98 produtos e 629 variantes; tabelas dimensionais completas, fotos PNG originais e desenhos técnicos esquemáticos de /desenhos_produtos/ incorporados localmente; arquivos restritos a login isolados da vitrine).
- **Carolfix**: 16 produtos de normas mecânicas (1.020 variantes) extraídos do catálogo técnico oficial de 60 páginas (rolamentos rígidos, mancais UCPA/UCT/UCFL, porcas KM e travas MB, anéis de retenção DIN 471/472/6799, molas prato DIN 2093, arruelas DIN 137, pinos DIN 1481/7/1530 e parafusos olhal DIN 580/582). Produtos revendidos foram mantidos sob seus fabricantes originais (Merkbak/Kifix), evitando duplicação.
- **Reindexação e IDs particionados**: IDs de produtos e variantes organizados em faixas exclusivas por fornecedor (Vibra: 200000+, Merkbak: 201000+, Kifix: 202000+, Carolfix: 203000+).
- **Compilação e integridade**: Validados com êxito npx tsc --noEmit, npm run build:pages e npm run build (Vinext Worker). Fila persistente queue.json (148 sementes) e ledger status.json 100% finalizados.

## PDFs 2026 e início da coleta contínua Vibra-Stop — 20/10/2026

- Base Elevada Kifix: desenho técnico JPG público de alta resolução incorporado à galeria e à aba técnica; removido o documento restrito que antes levava ao site do fornecedor. A V2 agora oculta materiais não armazenados localmente, sem expor links diretos de fonte na aba. Vídeos públicos aparecem em player integrado no detalhe, inclusive o MP4 Vibra-Stop, sem botão externo.
- Identificadores Vibra-Stop passam a incluir a família quando o mesmo `model` existe em linhas diferentes; a colisão “Sem Chapa” foi reparada e a Mola Simples recolhida separadamente. Um modelo com tabela fora do padrão segue `blocked` para análise; nenhum item em revisão foi publicado.
- Ramon definiu que os PDFs são sempre a autoridade técnica sobre o site. A ordem obrigatória é coletar todos os modelos do fornecedor, depois confrontar os PDFs e alterar somente os campos necessários. A edição pública de agosto/2026 do catálogo de molas é a revisão mais recente; a cópia recebida de abril/2026 permanece guardada.
- Coleta Vibra-Stop avançou além dos três primeiros modelos, mantendo cada ficha, foto original, documento, vídeo oficial e snapshot no estágio `needs_review`, sem alterar o catálogo público. Contagens e próxima URL estão no ledger. Corrigido o extrator de descrições para que não inclua tabela e rodapé quando uma família não tiver todos os rótulos; fichas já coletadas foram regeneradas a partir do snapshot bruto.
- Dois catálogos atualizados Vibra-Stop recebidos, preservados em `public/downloads/suppliers/vibra-stop/2026/` e registrados com SHA-256 e páginas em `data/harvest/supplier-documents.json`. Manual vivo agora exige confronto de todos os produtos com catálogos/datasheets após terminar cada fornecedor, com resolução documentada de divergências e preservação da foto original quando não houver imagem nova.
- O PDF de molas atualmente público no fabricante difere do anexo recebido apesar de ambos indicarem “Edição 2026”: a revisão pública com criação em agosto modifica as páginas 26 e 31, incluindo dimensões da Mola Sísmica Plus. Ambas as cópias ficaram preservadas; a revisão pública foi marcada como candidata preferencial, sujeita à conferência por código. O catálogo geral enviado é idêntico ao público por SHA-256.
- Corrigida a descrição do piloto Tradicional com Chapa: a edição 2026 distingue o modelo de chapa do modelo de dois furos. Ficha e catálogo 2026 vinculados no detalhe.
- Coleta real retomável iniciada pela Vibra-Stop: Malha de Aço (5 referências), Sem Chapa (6) e Chapa + 2 Furos (3) baixados com fotografias, imagens técnicas e fichas PDF. Permanecem em `needs_review` e fora da listagem ativa até conferência. A Malha de Aço tem divergência entre catálogo 2026 (malha galvanizada), ficha 2025 (inox 304) e texto genérico do site (borracha); não foi inventada especificação definitiva.
- Site V2 do ChatGPT passou a acesso público por decisão do proprietário. A correção da página inicial foi publicada na versão 4; a raiz e a API responderam HTTP 200, e a navegação desktop/móvel dos 4 pilotos foi testada também no GitHub Pages. A V1 permanece congelada.

## Pilotos técnicos e continuidade de coleta — 20/10/2026

- Quatro produtos-piloto coletados e preparados para a V2: Vibra-Stop Tradicional com Chapa (6 referências, ficha PDF, fotos/aplicação/instalação, vídeo oficial por link), Merkbak V2R sem alma (6 medidas, duas imagens, três abas), Kifix Base Elevada (9 referências e 3 imagens; ZIP de desenhos requer login) e Carolfix Anel de Retenção para Eixo Liso (24 códigos da página 18 do PDF).
- Catálogo ativo passa a 4 produtos/45 referências, sem preços ou prazos de fornecedores. Filtro por fornecedor, dados técnicos dimensionais, documentos e aba de vídeo no detalhe. Hero deixa de depender dos IDs arquivados da V1. Regra de duplicação: fornecedor prevalece; Carolfix só entra quando exclusiva.
- Imagens originais locais por produto, manifesto de arquivos com origem/hash, mapa de 148 sementes e fila retomável. Manual vivo `01 ORIENTAÇÕES PARA NOVAS IA's.md` para Codex/Antigravity em Ubuntu + Playwright. Vídeo Vibra-Stop de ~140 MB não foi hospedado no Git; desenho Kifix restrito não foi baixado. Anomalia `d3=45,6` da referência Carolfix 525.160 pendente de revisão técnica.
- API D1 da V2 migra somente o estado inicial vazio e intocado para os pilotos, sem sobrescrever revisão administrativa. TypeScript, builds Pages/Worker e navegação Playwright 390/1440 px validados.

- Catálogo de 50 produtos/290 medidas da V1 arquivado em `data/archive/catalog-v1.json`, fora da listagem ativa, com restauração assistida por `scripts/catalog-restore.mjs`.
- Catálogo ativo iniciado vazio. API da V2 passa a usar estado próprio `catalog_v2` e o frontend aponta para o Site V2; nenhuma leitura ou gravação de catálogo usa o Site original.
- TypeScript, build GitHub Pages e build Worker passaram. O acervo antigo e os arquivos técnicos permanecem disponíveis no histórico Git e no arquivo de backup.

# V2 — Base independente — 19/10/2026

- Projeto duplicado a partir da versão 2.7.0 para uma nova linha de evolução, preservando o site anterior sem alterações.
- Novo repositório e GitHub Pages em `carol-componentes-v2`, com prefixo estático próprio.
- Novo projeto de hospedagem no ChatGPT Sites, sem reutilizar a identidade de publicação do site congelado.
- TypeScript e build estático validados antes da primeira publicação da V2.

# 2.7.0 — Identidade oficial em todo o primeiro site — 10/10/2026

- Azul-marinho, dourado e superfícies claras no catálogo, produto, diálogos, validação, privacidade e administração.
- Contraste de texto e foco revistos; verde reservado a WhatsApp e estados semânticos.
- Novo título de contato: “Encontre a solução para sua indústria.”
- Metadados de navegador e web app alinhados à identidade. Recursos e segundo site preservados.

## 2.6.0 — 2026-10-07
Logo oficial no cabeçalho, rodapé, favicon ICO e ícones iOS/PWA. Reset administrativo por segredo versionado no servidor, revogando sessões antigas uma vez; troca inicial opcional.

## 2.4.0 — 2026-10-06
- Corrige o reconhecimento de caminhos de imagens recebidas da API após o transform do Pages, inclusive fotos técnicas em descrições. Regressão verificada com imagens realmente carregadas.
## 2.5.0 — 2026-10-07
Produtos salvos entram no contador superior e na seleção enviada ao WhatsApp/e-mail. Uma referência já especificada não é duplicada pelo favorito. Medidas ausentes são sinalizadas; quantidades e remoção funcionam na seleção. Ícone de salvar com contraste e preenchimento visíveis. Validação em navegador com persistência e payload de contato interceptado, sem envio real.

- Marca Componentes Industriais na mesma linha; remove a repetição acima do título; CTA Chamar no WhatsApp e assinatura discreta do autor.
- Administração: botões de ação alinhados, galeria de até 10 fotos, seleção/remoção de principal, categorias existentes e cadastro de nova categoria.
- Endereço gerado automaticamente por nome, com sufixo para duplicidade; produtos existentes mantêm o endereço ao editar.
- Galeria de miniaturas no produto público; ícones de tela inicial iOS/Android, manifest standalone e nome curto Carol.
- Testes: home/produto/admin com dados de API, cadastro com duas fotos em R2 local, marca e responsividade 320/390/768/1024/1440.

## 2.3.0 — 2026-10-06
- Timeline vinculada à própria linha, progressão reversível de 1984 a 2026 e traço mais espesso; remoção da nota visível solicitada.
- Marca capitalizada, CTA WhatsApp verde, ícone de comparação em colunas e catálogo visual maior.
- Navegação Pages interna; validação externa removida.
- Administração autenticada, catálogo D1 compartilhado, CRUD, 12 destaques, Excel completo, prévia de substituição e snapshots.
- Consulta OpenCNPJ e mensagens empresariais formatadas; e-mail condicionado ao provedor configurado.
- Foto PBF recuperada da origem; registro em data/image-recovery-v23.json.

# Histórico

## 2.2.0 — 06/10/2026
História em QUATRO marcos cronológicos (1984/2000/2014/2026), frase de impacto e alinhamento superior; substitui completamente os três passos comerciais. Datas intermediárias propostas, conforme autorização, identificadas para validação. Logos sociais ampliados e links corrigidos. Localização apenas Nosso ponto de encontro. Carrossel compacto com cinco marcas, pausa acessível e catálogos/seleções ilustrativas. Treze logos individuais de pagamento. Contatos/horários físicos e virtuais com novo domínio, único WhatsApp Joinville. Comparação vertical móvel em cartões, foco/abertura de produto preservados. Corrigido overflow em 320 px.

Segundo alvo de build para GitHub Pages, reutilizando interface/dados/assets, com base de URL e 404 SPA; frete local estimado e contato com rascunho no dispositivo, sem e-mail/D1. Workflow de publicação, scripts de prévia, AGENTS.md, handoff detalhado e manual de domínio/continuidade. Arquitetura Worker/Sites preservada. TypeScript/build estático e navegação/layout móvel passaram; publicação depende da configuração/audiência autorizada no GitHub.


## 2.1.0 — 06/10/2026
Volante com entrada de rotação após carregar a imagem, giro de 155° no hover e maior resposta à rolagem. Apoiar/Fixar com zoom que preserva clique. Efeitos desativados quando há preferência por redução de movimento.

Sobre reescrito com base no institucional antigo e continuidade de direção informada pelo usuário, sem transportar os números de estoque/clientes do grupo anterior para a nova empresa. Comparação com botão nomeado/estado selecionado, instruções expansíveis e barra orientando selecionar a segunda peça.

CNPJ e telefone formatados durante digitação e colagem; validação junto ao campo ao completar e ao sair; submissão bloqueada em caso inválido. Telefone validado no cliente e servidor por DDD e estrutura de fixo/celular; não verifica titularidade ou existência da linha. CNPJ preserva suporte alfanumérico e verifica dígitos, sem consulta cadastral.

WhatsApp com símbolo reconhecível e botão verde. Seção exclusiva de redes com três canais reais/indicados: Instagram Joinville, Facebook compartilhado do histórico e LinkedIn Joinville. Publicações não disponíveis na consulta não foram inventadas ou apresentadas como feed.

TypeScript, integração e testes em navegador passaram; máscaras, campos inválidos, colagem internacional, fixo, comparação, animações, clique/zoom, móvel e redução de movimento verificados.

## 2.0.0 — 06/10/2026
Nova direção Movimento e proximidade: verde mineral, abertura assimétrica e imagens integradas ao fundo. Movimento de peças e linha do percurso ligados à rolagem, cabeçalho compacto, progresso de leitura e navegação ativa. Painel de mapa inspirado na organização do RFK com alcance nacional.

Busca passa a mostrar resultados no próprio lugar; produto abre sobre o contexto e preserva busca/filtros/posição. URLs completas continuam acessíveis. Corrigido posicionamento de diálogos e camadas de contato sobre produto. Texto de contato simplificado para Continuar no WhatsApp; encaminhamento após registro, com CNPJ e telefone obrigatórios. E-mail continua sem disparo real, conforme decisão do usuário.

Validado em navegador desktop e móvel: teclado na busca, variante/cotação, abertura/fechamento, rolagem preservada, navegação ativa, animação, mapa, formulário, único WhatsApp e redução de movimento. Zero exceções no navegador. Integração de catálogo/rotas/PDF/frete/contato/feedback passou.
## 1.0.0 — 06/10/2026
Primeira direção Precisão industrial: catálogo, cotação, favoritos, comparação, frete demonstrativo, contato obrigatório CNPJ/telefone, PDF atualizado, mapa e validação autenticada. Exclusivamente Joinville e único WhatsApp. E-mail demonstrativo conforme confirmação. Roadmap e infraestrutura documentados. Segunda variação visual ainda não implementada.

## Versionamento
Patch para correções; minor para funcionalidades e refinamentos relevantes; major para mudanças de arquitetura/operação. Cada entrega documenta problema, comportamento, validação e limitações. Branch curta por melhoria, commits descritivos, tag por entrega. Preservar primeira direção ao implementar a segunda.
