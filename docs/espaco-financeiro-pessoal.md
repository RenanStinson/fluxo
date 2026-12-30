# Especificação do espaço financeiro pessoal

## Autenticação

O usuário entra com Google usando apenas identificação básica, e-mail e perfil. O identificador permanente é o UUID atribuído pelo Supabase Auth. O primeiro acesso autenticado cria, de forma idempotente, o perfil e um único espaço pessoal. Contas existentes passam pelo mesmo fluxo no próximo acesso.

Os cookies persistem entre aberturas do navegador enquanto a sessão estiver válida. O Supabase SSR tenta renovar a sessão nas rotas privadas. O logout em **Configurações** encerra a sessão daquele navegador e retorna ao login. Em outro dispositivo, entrar com a mesma identidade abre o mesmo espaço.

## Dados e comportamento

- Cada espaço mantém receitas, despesas, categorias, tipos de lançamento e preferências de aparência. Categorias e tipos têm nomes únicos dentro do espaço e podem ser usados em lançamentos do mesmo espaço.
- O resumo do mês apresenta as ocorrências previstas dos lançamentos. Editar ou excluir uma regra afeta suas ocorrências calculadas.
- As configurações guardam tema, cor principal, transparência dos cards e uma imagem de fundo opcional. A imagem é enviada pelo dispositivo e armazenada em bucket privado, no caminho reservado para o UUID do dono. As regras estão em **Personalização da aparência**.
- Os dados financeiros ficam no PostgreSQL do Supabase. O consentimento do Google usa apenas os escopos de identidade.

## Critérios de aceitação

- Sessões ausentes ou inválidas recebem login ao abrir uma página privada. A imagem de fundo exige uma sessão válida. As respostas privadas impedem cache compartilhado.
- O servidor deriva o proprietário da sessão. Nenhum formulário recebe a identidade de quem é dono do registro. O banco aplica RLS em toda tabela do espaço. Chaves estrangeiras compostas impedem vínculos com categorias ou tipos de outra conta.
- Com duas identidades de teste, cada uma pode criar, ler, alterar e apagar seus próprios registros. Seleção, inclusão, alteração e exclusão de registros alheios são bloqueadas pelo banco. O teste inclui mudança de proprietário e vínculos com dados de outra conta.
- Ao recarregar Configurações, a aparência salva é exibida. Uma imagem de outra conta permanece inacessível. Campos inválidos e falhas de gravação recebem mensagens em português.

## Dashboard mensal

- O dashboard em `/dashboard` abre no mês atual de São Paulo quando o endereço não indica um período. Os controles **Anterior**, **Seguinte** e **Mês de referência** mudam o mês e o ano. Um período inválido volta ao mês atual.
- O total de receitas e o total de despesas somam as ocorrências do período em centavos. O saldo é a diferença entre os dois totais. Sem ocorrências, os três indicadores mostram R$ 0,00. O saldo positivo e o negativo recebem cores e rótulos distintos.
- O dashboard lista até cinco ocorrências, da data mais recente para a mais antiga, com categoria, tipo, direção e frequência. **Ver todos** abre o extrato do mesmo mês. O extrato reúne a lista completa e as ações para editar e excluir os lançamentos. A inclusão fica na tela **Novo lançamento**. Categorias e tipos são gerenciados em **Configurações**. Após gravar uma alteração, os indicadores e o extrato usam os dados atualizados. A página não inclui controle de limite financeiro.
- **Ocultar valores** mascara os três indicadores e os valores da lista, inclusive o destaque que indicaria o sinal do saldo. A escolha é gravada neste navegador para a conta autenticada e é mantida durante a navegação mensal e após atualizar a página.

### Visão geral

O Dashboard segue o layout de referência aprovado: cabeçalho em blocos flutuantes, cartões bem arredondados, botões em pílula, números grandes, gráficos e listas compactas. As cores continuam as do tema do Fluxo e a cor principal escolhida pelo usuário. Tudo usa componentes do shadcn/ui: `Card`, `Button`, `Badge`, `Tabs` (variante em pílula), `Progress`, `Avatar`, `Tooltip`, `NativeSelect` e `Chart`, que usa Recharts.

- **Cabeçalho comum a todas as páginas privadas:** três blocos soltos. À esquerda, a marca Fluxo numa pílula. No centro, o menu em pílula, com o destino ativo na cor principal. À direita, o alternador de tema e a foto do perfil, que leva a **Configurações → Perfil** e mostra as iniciais quando não há foto. Abaixo, o título da página. No celular, o menu fica na barra inferior.
- **Trilho de seções:** em telas a partir de 1280 px, uma coluna de botões redondos à esquerda leva a Indicadores, Fluxo, Categorias, Modalidades e Últimos lançamentos, com rolagem suave. Os botões ficam centralizados na coluna e no meio da altura da tela, e acompanham a rolagem sem sair da área do painel. O botão da seção visível fica na cor principal, e cada botão tem nome acessível e dica ao passar o ponteiro.
- **Abertura:** uma saudação pelo horário de São Paulo ("Bom dia", "Boa tarde" ou "Boa noite") com o primeiro nome do perfil, ou "Olá" sem nome. Ao lado ficam o seletor de mês em pílula (**Anterior**, **Mês de referência** com **Consultar** e **Seguinte**) e **Ocultar valores**.
- **Indicadores:** **Saldo do mês**, **Receitas**, **Despesas** e **Saldo previsto** do mês seguinte. Cada cartão tem um recorte redondo no canto superior direito com um botão de atalho. O recorte é uma máscara, então o fundo do usuário aparece através dele. Os três primeiros comparam com o mês anterior, como "R$ 300,00 a mais que em novembro" ou "Igual a novembro". O saldo previsto compara com o saldo do mês em consulta.
  - **Atalhos:** Receitas e Despesas abrem o Extrato com o filtro de natureza. Saldo abre o Extrato do mês. A previsão abre o resumo do mês seguinte.
  - **Cor da comparação:** indica se a mudança é favorável. Mais receita ou mais saldo é favorável; mais despesa não é.
  - **Cálculo da previsão:** usa as recorrências, as parcelas e as alterações de série já previstas para o mês seguinte.
- **Fluxo dos últimos meses:** barras com degradê da cor principal, com abas **Receitas** e **Despesas** e um seletor de **6** ou **12 meses** até o mês em consulta. O mês em consulta aparece destacado, com uma linha tracejada e o valor numa pílula. Os valores incluem as ocorrências previstas de recorrências e parcelas.
- **Despesas por categoria:** uma rosca do mês nas cores das categorias, com a maior categoria no centro e uma legenda com valor e percentual entre parênteses. Aparecem as cinco maiores categorias, e as demais se somam em **Outras**. Lançamentos sem categoria entram em **Sem categoria**.
- **Despesas por modalidade:** únicas, recorrentes e parceladas, cada uma com ícone, valor, percentual e barra de progresso.
- **Últimos lançamentos:** até cinco ocorrências, com o ícone da categoria, a descrição, a categoria, o tipo, a frequência e o valor com sinal. Mantém **Novo lançamento** e **Ver todos**.
- **Sem dados:** sem despesas no mês, a rosca e as modalidades mostram uma mensagem no lugar do gráfico. Os indicadores mostram R$ 0,00.
- **Valores ocultos:** além dos indicadores e da lista, ficam ocultas as comparações, os gráficos e as barras de modalidade, porque as proporções também revelam valores. Uma mensagem indica como exibi-los.
- **Acessibilidade:** os gráficos usam o `accessibilityLayer` e têm uma lista equivalente para leitores de tela. As cores nunca são o único indicador: as comparações têm texto e ícone de tendência.
- **Metas de reserva (FLX-13):** acompanhamento mensal manual, independente dos lançamentos. A meta usa o valor-alvo vigente em todos os meses consultados. Editá-lo recalcula o percentual e o que falta sem modificar os aportes e retiradas. Veja o [aceite técnico](backlog.md#aceite-técnico-do-flx-13).
- **Fora do escopo:** contas, cartões, investimentos, busca, notificações e recomendações automáticas.

#### Celular

- O Dashboard abre com a saudação e uma frase sobre o mês: "Suas finanças estão no azul em dezembro.", "As despesas passaram as receitas em dezembro.", "Receitas e despesas empatam em dezembro." ou "Nenhum lançamento em dezembro ainda.". Com os valores ocultos, a frase é neutra ("Seu resumo de dezembro está pronto.") para não revelar o sinal do saldo.
- O saldo do mês aparece num cartão escuro em destaque, num tom profundo da cor principal. O cartão mostra o mês, o botão de ocultar ou exibir valores e a comparação com o mês anterior. Abaixo, três blocos levam a Receitas, Despesas e Previsto. A partir de 768 px, os quatro cartões com recorte substituem esse resumo.
- O título "Visão geral" fica oculto no celular, mas continua disponível para leitores de tela. Em telas maiores, ele fica na coluna do conteúdo, alinhado aos cartões e ao lado do trilho de seções.

### Novo lançamento

- A tela tem um botão de voltar e um título. A natureza é escolhida em pílulas (**Despesa** com seta para cima em vermelho, **Receita** com seta para baixo em verde). O valor aparece grande num bloco branco, com o prefixo R$ e a categoria logo abaixo. Seguem a descrição, o tipo, a modalidade, a competência com ícone de calendário e o botão **Adicionar lançamento**, largo e alto, no fim.
- A edição de um lançamento no Extrato continua com o formulário compacto.

## Página inicial pública

A rota `/` apresenta o Fluxo, os benefícios do resumo mensal, a projeção de recorrências e parcelas e as opções de privacidade. O exemplo financeiro usa valores ilustrativos. A página abre sem sessão ou consulta ao Supabase. Os botões de entrada levam a `/login`, e o login bem-sucedido leva a `/dashboard`. Acesso direto ao dashboard, ao extrato ou às configurações continua exigindo autenticação.

### Conceito visual

- O topo tem fundo verde-escuro com uma grade sutil, que se dissolve num degradê até o fundo claro da página. O título é grande e de traço leve. O botão principal usa o verde-limão do Fluxo (`#a3e635`) em formato de pílula, com o ícone de seta num círculo. Um cartão flutuante mostra o resumo do mês.
- A marca, a fonte de títulos e a paleta verde do Fluxo são mantidas. As peças são componentes do shadcn/ui: `Button`, `Card`, `Badge` e `Separator`. Os desenhos dos exemplos são feitos em CSS e SVG, sem imagens externas.
- As animações usam Motion (`motion/react`) num Client Component isolado: a abertura entra em sequência, as seções aparecem ao rolar, o cartão de resumo flutua, a linha do gráfico é desenhada e os cartões de categoria sobem com o ponteiro. A página continua estática e o conteúdo vem renderizado do servidor.
- A sequência de seções é: cabeçalho com navegação em pílula; abertura; três fatos do produto; resumo do mês com cartões de exemplo; grade "Simples e sem planilhas" (recorrências e parcelas, categorias e tipos, começo rápido com espaço privado); personalização da aparência; chamada final em painel verde; rodapé.
- Os números destacados descrevem o produto: 5 modalidades de lançamento, 2 formas de entrar e 6 cores de destaque. A página não exibe métricas de usuários, depoimentos, logotipos de parceiros nem lojas de aplicativos, porque não correspondem ao Fluxo. Também não anuncia recursos fora do escopo, como cartões, integração bancária ou recomendações automáticas.
- **Responsivo:** no celular a navegação em pílula dá lugar ao botão **Entrar**, as colunas viram uma só e os cartões do resumo do mês ficam um abaixo do outro, sem sobreposição. Os alvos de toque têm pelo menos 44 px.
- **Acessibilidade:** a hierarquia de títulos é contínua, os desenhos decorativos usam `aria-hidden` e os exemplos são identificados como ilustrativos. Textos e botões têm contraste mínimo de 4,5:1, o foco é visível em fundos claros e escuros e as animações respeitam `prefers-reduced-motion`.

### Miniatura de compartilhamento

**Objetivo:** ao colar o link do Fluxo num app de mensagem ou rede social, aparece uma miniatura com a marca e o que o app faz.

- `app/opengraph-image.tsx` gera no build uma imagem PNG de 1200 × 630 com a marca, o selo "Finanças pessoais, mês a mês", o título e o texto da página inicial e quatro recursos: receitas e despesas, recorrências e parcelas, previsão do próximo mês e privacidade. A imagem usa só valores ilustrativos ("Positivo", barras sem números).
- Os metadados do layout raiz completam a prévia: título, descrição, `og:site_name`, `og:locale` `pt_BR`, `og:type` `website` e cartão `summary_large_image`, com texto alternativo da imagem.
- `metadataBase` usa o domínio de produção da Vercel na produção, o endereço da própria prévia nos deploys de prévia e `localhost` no desenvolvimento, para que a imagem tenha URL absoluta.

**Critérios de aceite:** a página inicial entrega `og:image` e `twitter:image` com 1200 × 630, `image/png` e texto alternativo, e a imagem fica abaixo de 300 KB.

**Casos de erro:** sem variável de domínio da Vercel, a base cai para `localhost`, e só a prévia local fica com URL local.

## Cadastro de lançamentos

- O cadastro fica na tela **Novo lançamento** (`/lancamentos/novo`), aberta pelo menu principal e pelo Dashboard com a competência em consulta. Após salvar, o formulário fica pronto para outro lançamento e oferece o extrato daquele mês.
- **Despesa** e **Receita** iniciam o formulário. Após a escolha, aparecem valor, descrição, tipo, categoria, modalidade e competência. Parcelas são solicitadas apenas na modalidade parcelada.
- Receitas podem ser únicas ou recorrentes mensais. Despesas também podem ser parceladas mensalmente. O usuário gerencia os tipos por natureza e pode deixar tipo e categoria em branco.
- Valor positivo em reais, descrição, natureza, modalidade e competência são obrigatórios. A competência é informada como mês e ano. O primeiro dia é usado internamente como representação do mês, sem significado de vencimento.
- A interface formata o valor em BRL com vírgula e duas casas decimais. O servidor converte o valor validado para centavos. O banco verifica valor, competência, modalidade e se o tipo escolhido pertence ao espaço e à natureza correta.
- Cliques durante o envio são bloqueados. Uma nova tentativa com os mesmos dados reutiliza o identificador do envio até receber a confirmação. A combinação de proprietário e identificador é única no banco.

### Modalidades de despesas

- **Única**, **Recorrente** e **Parcelamento** formam um controle horizontal de seleção única operável por teclado. **Única** é o padrão de um novo lançamento. A competência editável começa no mês e ano em consulta.
- **Única** contribui com o valor integral somente no mês escolhido. **Recorrente** pede mês e ano iniciais e contribui uma única vez por competência a partir do início. A projeção ocorre a partir da regra salva, sem inserções mensais.
- Uma despesa recorrente começa sem data de término. No gerenciamento do extrato, a ação **Encerrar recorrência** usa a competência em consulta como o último mês incluído e solicita confirmação. Competências anteriores ao início não permitem encerrar a regra. O encerramento mantém as ocorrências até o mês confirmado e remove as posteriores do extrato e do dashboard. Apenas o proprietário pode encerrar uma regra.
- **Parcelamento** usa o total da compra e uma quantidade inteira de pelo menos duas parcelas. A tela pede quantidade, mês e ano iniciais e calcula a prévia de valores. A divisão em centavos arredonda para baixo nas primeiras parcelas e ajusta o restante na última. A quantidade deve permitir pelo menos um centavo por parcela e todas devem caber no calendário suportado. Valores, competências e quantidades inválidos impedem salvar.
- O extrato e o dashboard mostram somente o valor e a posição da parcela da competência consultada. Uma compra de R$ 1.200,00 em quatro parcelas de novembro de 2026 a fevereiro de 2027 contribui com R$ 300,00 em cada mês e deixa de aparecer em março. A soma das parcelas deve coincidir com o total mesmo quando a divisão tiver resto.

### Modalidades de receitas

- O seletor horizontal oferece **Única** e **Recorrente**. A modalidade parcelada é rejeitada pelo formulário, pelo servidor e pelo banco.
- **Única** usa como padrão o mês em consulta, permite definir outra competência e contabiliza o valor integral somente no mês escolhido.
- **Recorrente** pede mês e ano iniciais. A receita começa por tempo indeterminado e é contabilizada uma única vez em cada competência a partir do início, inclusive nas projeções futuras.
- No extrato, o proprietário pode usar **Encerrar recorrência** depois de selecionar o mês desejado. O mês confirmado ainda contabiliza a receita. A ação preserva as ocorrências anteriores e remove as posteriores do extrato e do dashboard. Um mês anterior ao início não permite encerrar a regra.

### Gerenciamento de séries

- No Extrato, abra **Ver detalhes** na ocorrência da competência em consulta. A recorrência ou o parcelamento tem um identificador estável. Alterações pontuais, mudanças de recorrência a partir de um mês e exclusões pontuais ficam vinculadas a esse identificador. Uma série gera no máximo uma ocorrência por competência.
- Em recorrências, **Somente este mês** altera ou exclui apenas a competência em consulta. **Este mês e os próximos** altera as ocorrências do período escolhido em diante ou encerra a série antes dele, preservando o histórico. **Toda a recorrência** edita ou exclui a série inteira. A ação separada **Encerrar recorrência** ainda inclui o mês escolhido como última competência.
- Em parcelamentos, é possível editar uma parcela ou a compra completa. A parcela individual pode ter descrição, classificação e valor próprios. O total e a quantidade continuam sendo os dados do plano. Alterar a compra completa recalcula as parcelas a partir do valor total e da quantidade, com os centavos restantes na última. A posição original das parcelas é mantida ao excluir uma, e excluir a selecionada e as seguintes preserva os valores e posições anteriores.
- Uma edição de alcance maior substitui alterações pontuais ou futuras no seu período e mantém as exclusões já feitas. O início, a natureza e a modalidade da série permanecem fixos na edição de uma ocorrência. A edição de uma série encerrada mantém seu limite de competências.
- Alterações validadas são gravadas numa transação com o proprietário derivado da sessão. Uma ocorrência inexistente, uma seleção desatualizada ou um escopo incompatível gera erro sem alterar a série. Exclusões pedem confirmação com o alcance escolhido. Ao salvar, o Extrato e o Dashboard usam a projeção atualizada, inclusive ao navegar por competências anteriores ou seguintes.

### Matriz de comportamento

| Regra | Despesa única | Despesa recorrente | Despesa parcelada | Receita única | Receita recorrente |
| --- | --- | --- | --- | --- | --- |
| Valor | Sim | Sim | Sim (total) | Sim | Sim |
| Descrição | Sim | Sim | Sim | Sim | Sim |
| Tipo | Sim | Sim | Sim | Sim | Sim |
| Categoria | Sim | Sim | Sim | Sim | Sim |
| Mês e ano | Sim | Sim (início) | Sim (início) | Sim | Sim (início) |
| Dia | Não | Não | Não | Não | Não |
| Último mês obrigatório | Não | Não | Não | Não | Não |
| Quantidade de parcelas | Não | Não | Sim | Não | Não |
| Repetição mensal | Não | Sim | Sim | Não | Sim |
| Duração indeterminada | Não | Sim | Não | Não | Sim |
| Soma ao saldo | Não | Não | Não | Sim | Sim |
| Subtrai do saldo | Sim | Sim | Sim | Não | Não |

- Valor, descrição e mês/ano são obrigatórios. Tipo e categoria estão disponíveis em todas as modalidades e podem ficar em branco.
- Nenhuma modalidade pede dia ou último mês. A recorrência pode ser encerrada depois, pelo Extrato, e o fim do parcelamento é calculado pela quantidade de parcelas.
- A quantidade de parcelas só existe na despesa parcelada. Receita parcelada é rejeitada pelo formulário, pelo servidor e pelo banco.
- `tests/entry-behavior-matrix.test.mjs` verifica cada célula da matriz nas cinco modalidades.

## Extrato financeiro

- O Extrato abre no mês atual ou na competência indicada pelo Dashboard. A navegação por mês inclui projeções. O **Histórico** permite consultar um ano por vez, incluindo as movimentações passadas, as compras parceladas e os lançamentos futuros já cadastrados. Ocorrências futuras de recorrências abertas após a competência de início são consultadas na visão **Por mês**.
- No topo ficam a escolha entre **Por mês** e **Histórico** em pílula, a navegação de período, a busca pela descrição e um botão **Filtros**. O botão abre mês ou ano, natureza, modalidade, categoria e tipo, e vem aberto e destacado quando algum desses filtros está aplicado.
- Cada movimentação é uma pílula com o ícone da categoria, a descrição, categoria · tipo · modalidade ou parcela, e o valor com sinal: verde para receita, vermelho para despesa. As pílulas ficam agrupadas sob o mês de competência.
- A lista exibe descrição, valor em reais, natureza, tipo, categoria, competência, modalidade e posição da parcela quando houver. **Ver detalhes** abre as informações da série e as ações do lançamento. Ao gerenciar um registro no Histórico, a competência considerada é a da ocorrência aberta.
- Natureza, categoria, tipo, modalidade e descrição se combinam com a competência ou o ano em consulta. A busca na descrição encontra trechos sem distinção de maiúsculas ou acentos. O filtro considera os dados efetivos da ocorrência após seus ajustes, e o período seguinte ou anterior conserva os filtros. **Limpar filtros** mantém o período em consulta.
- Filtros inválidos ou de itens que já não existem no espaço são ignorados. Se os filtros não encontrarem registros, a tela informa o resultado e oferece uma forma de limpar os filtros. A sessão e as políticas de isolamento continuam sendo aplicadas antes de ler os dados. Exclusões, pontuais ou de uma série, pedem confirmação.

## Tipos de lançamento

- A seção **Tipos de lançamento**, em **Configurações**, lista os tipos de despesas e receitas com seu estado. É possível cadastrar, renomear, ativar, desativar e excluir tipos. A natureza pode ser alterada enquanto o tipo estiver sem vínculos. Excluir um tipo em uso é bloqueado no banco para preservar o histórico. Desativá-lo o retira das novas seleções e mantém sua identificação nos lançamentos, nas séries e nos filtros do Extrato.
- Após a escolha de **Receita** ou **Despesa**, o cadastro oferece apenas os tipos ativos daquela natureza. A troca de natureza limpa um tipo incompatível. Ao editar uma ocorrência, seu tipo desativado ainda pode ser mantido. Novos vínculos com tipos desativados, de outra natureza ou de outra conta são rejeitados pelo banco. Tipo, categoria e modalidade são classificações independentes.
- O nome deve ter de um a 72 caracteres. Nomes iguais dentro da mesma natureza são rejeitados, mesmo com diferenças de maiúsculas, minúsculas e espaços nas pontas. O mesmo nome pode existir como receita e despesa. Nomes e vínculos inválidos recebem mensagens no formulário.
- O primeiro acesso cria **Fixa**, **Variável**, **Eventual**, **Investimento** e **Outros** para despesas, e **Salário**, **Renda extra**, **Comissão**, **Rendimentos** e **Outros** para receitas. Os tipos iniciais têm as mesmas regras de personalização que os demais.

## Categorias

- **Configurações → Categorias** permite editar o nome, a cor, o ícone e o uso em receitas, despesas ou ambas. O primeiro acesso cadastra as categorias sugeridas, com cor e ícone editáveis. O Extrato e o Dashboard exibem a identificação da categoria com o ícone e a cor escolhidos.
- Nomes iguais com diferenças apenas de maiúsculas, minúsculas ou espaços nas pontas são considerados duplicados quando os usos se sobrepõem. Uma categoria **Ambas** ocupa os dois usos. O mesmo nome pode existir em uma categoria só de receita e outra só de despesa.
- Novos lançamentos oferecem apenas categorias ativas compatíveis com a natureza escolhida. Ao editar um lançamento, uma categoria desativada já vinculada pode ser mantida. Categorias desativadas continuam no histórico e nos filtros. A ampliação de uso é permitida. A redução é bloqueada quando for incompatível com uma movimentação já vinculada.
- Categorias sem vínculos podem ser excluídas diretamente. Para categorias em uso, o usuário pode desativar ou escolher uma substituta ativa e compatível com todas as movimentações vinculadas. Após confirmação, a substituição atualiza os vínculos de lançamentos e ajustes de série e exclui a antiga numa única transação. Valores, datas, modalidades e demais campos financeiros são preservados.
- O servidor e o banco validam propriedade, situação, natureza e dados de aparência. Erros de duplicidade, categoria indisponível ou destino incompatível recebem mensagens no formulário sem modificar o histórico.

## Configurações

- **Configurações** é a entrada para as preferências do espaço pessoal e oferece navegação para **Perfil do usuário**, **Aparência**, **Categorias**, **Tipos de lançamento**, **Conta e segurança** e **Sair**. Tema, cor, opacidade e imagem de fundo ficam juntos em **Aparência**.
- O perfil mostra nome, e-mail e foto da conta autenticada. Quando a conta está vinculada ao Google, o nome e a foto usam os dados do perfil trazidos pelo login. O e-mail vem da identidade da conta no Supabase Auth. Se um campo estiver ausente, a tela indica isso. Se a foto não estiver disponível ou tiver falha de carregamento, a interface apresenta as iniciais ou um ícone de perfil.
- **Conta e segurança** mostra os métodos vinculados e o estado da verificação do e-mail com base na sessão autenticada. **Sair** encerra a sessão neste dispositivo e retorna ao login. Uma falha mantém o usuário em Configurações e exibe uma mensagem na seção **Sair**.
- O perfil é somente leitura. Nome, e-mail e foto não são editados no Fluxo e acompanham os dados da autenticação.
- A sessão é validada no servidor antes de ler as configurações. Nome e foto são usados para exibição. O acesso ao espaço financeiro continua derivado do identificador autenticado do usuário.

## Navegação e experiência de uso

O Fluxo é desenhado primeiro para o celular e se adapta a tablets e computadores.

### Menu principal

- As páginas privadas compartilham um layout. O cabeçalho, o menu e as preferências de aparência permanecem montados durante a navegação, e só o conteúdo da página muda.
- Em telas menores que 768 px, uma barra inferior fixa oferece **Início**, **Extrato**, **Novo lançamento** e **Configurações**. **Novo lançamento** fica no centro da barra, num botão circular maior, na cor principal. Os itens têm pelo menos 48 px de altura e respeitam a área segura da tela.
- A partir de 768 px, os mesmos destinos ficam no cabeçalho, com **Novo lançamento** como botão principal. O item da página atual é marcado com `aria-current`.
- Os links do menu levam a competência em consulta (`?mes=AAAA-MM`). Por isso o mês escolhido acompanha a navegação entre Início, Extrato, Novo lançamento e Configurações.

### Comportamento responsivo

- Nenhuma tela deve ter rolagem horizontal entre 320 px e 1440 px. Os comandos principais ficam ao alcance do polegar.
- Regra de layout que evita o transbordamento no celular:
  - Toda grade que só define colunas a partir de um ponto de quebra começa com `grid-cols-1`. É o `minmax(0, 1fr)` do Tailwind, que limita a coluna à largura da tela.
  - As colunas proporcionais usam `minmax(0, …fr)`.
  - Sem isso, a coluna cresce até a largura do maior conteúdo, como um gráfico, uma faixa de cartões ou a opção mais longa de um seletor.
  - O seletor (`NativeSelect` do shadcn/ui) nunca passa da largura do contêiner.
  - O espaço pessoal e a página inicial usam `overflow-x: clip` como proteção. Isso impede a rolagem lateral sem criar contêiner de rolagem, então o trilho fixo e a barra inferior continuam funcionando.
- Nada se corta nem se sobrepõe em larguras intermediárias. Os pontos de quebra seguem o espaço que cada bloco tem de fato:
  - Entre 768 px e 1024 px, o menu do cabeçalho mostra só os ícones. O nome de cada destino continua acessível a leitores de tela e aparece na dica ao passar o mouse. A partir de 1024 px, os nomes voltam a aparecer.
  - Abaixo de 640 px, o botão **Consultar** da troca de mês vira um ícone de busca, para o campo do mês caber por inteiro.
  - O saldo em destaque no celular reduz a fonte conforme a largura da tela.
  - Os valores dos indicadores diminuem um tamanho quando o cartão fica estreito, como nas quatro colunas de telas largas.
  - A legenda de **Despesas por categoria** fica ao lado da rosca só quando o próprio cartão tem pelo menos 32rem de largura. Em cartões mais estreitos, ela fica abaixo.
  - Na página inicial, o hero e a seção **Resumo** só se dividem em duas colunas a partir de 1024 px. Abaixo disso, o texto vem primeiro.
  - O título do hero reduz a fonte até 2.1rem, para cada linha caber inteira numa tela de 320 px.
  - Os cartões de **Resumo** ficam empilhados no celular e lado a lado entre 640 px e 1024 px. A partir de 1024 px, ficam sobrepostos em colagem.
  - O bloco **Privado por padrão** põe o texto abaixo dos ícones no celular.
  - As cores da prévia de aparência quebram linha.
  - Os cartões da prévia de recorrências encolhem com o espaço disponível.
- O campo de valor abre o teclado decimal. Quantidade de parcelas e anos abrem o teclado numérico.
- A página se ajusta ao teclado virtual (`interactive-widget=resizes-content`). Enquanto um campo de texto está em foco, a barra inferior é recolhida, e os campos deixam margem ao rolar para o foco, de modo que o teclado não cubra o campo nem o botão de confirmação.
- A troca de mês e os filtros navegam sem recarregar a página inteira. As gravações atualizam os dados por Server Actions.
- Ao trocar de tela, o conteúdo aparece com uma transição curta de opacidade e deslocamento, sem mover o cabeçalho nem a barra inferior. Com `prefers-reduced-motion`, as animações são desligadas.
- O carregamento das páginas mostra um esqueleto no tema do usuário. Cada rota privada tem o próprio `loading.tsx`. Como o Next inclui os parâmetros da URL na chave do segmento da página, trocar de mês ou de filtro também mostra o esqueleto na hora, sem bloquear a navegação. Os itens do menu indicam a navegação em andamento. Botões de gravação mostram o estado de envio e ficam bloqueados até a resposta.
- Links para seções da mesma página, como os das Configurações e da página inicial, rolam de forma suave. A troca de rota continua instantânea: o `<html>` tem `data-scroll-behavior="smooth"`, como pede o guia de atualização do Next 16. Com `prefers-reduced-motion`, a rolagem é imediata.

### Validação de formulários

**Objetivo:** cada formulário mostra, junto do campo, o que corrigir, antes de enviar e também quando o servidor recusa.

- O mesmo esquema Zod de `lib/personal/model.ts` (ou `lib/auth/credentials.ts` no login) valida no navegador e de novo na Server Action. A validação do servidor continua sendo a de confiança.
- `lib/forms.ts` transforma os erros do Zod em mensagens por campo (`fieldErrors`) e uma mensagem geral. As Server Actions devolvem o mesmo formato.
- Os campos usam `Field` do shadcn/ui: `data-invalid` no campo, `aria-invalid` e `aria-describedby` no controle, e a mensagem em `FieldError` logo abaixo.
- Ao enviar com erro, o formulário não chama o servidor, mostra "Confira os campos destacados." e leva o foco ao primeiro campo inválido. Editar um campo apaga a mensagem dele.
- Cobertos: novo lançamento e edição de lançamento único, edição de série, categoria, tipo e login. Formulários sem texto livre (exclusões, estados, aparência) continuam validados só no servidor.

**Critérios de aceite:** um formulário vazio aponta cada campo obrigatório com a própria mensagem; valor, mês, parcelas, tamanho do texto e e-mail têm mensagens que dizem o que fazer; um envio válido no navegador grava exatamente o que o servidor grava (`form-validation.test.mjs`).

**Casos de erro:** se o servidor recusar um envio que passou no navegador (por exemplo, categoria desativada no meio do caminho), a mensagem do servidor aparece no aviso do formulário e, quando ligada a um campo, junto dele.

### Padrões de interface

- Toda a interface é composta com componentes do shadcn/ui. Componentes novos entram pelo CLI e usam os pacotes `@radix-ui/*` separados que o projeto já tem. As animações de entrada dos componentes usam `tw-animate-css`.
- Ações irreversíveis pedem confirmação num `AlertDialog`: excluir lançamento, categoria ou tipo, substituir categoria, encerrar recorrência e remover a imagem de fundo. O diálogo abre dentro do espaço pessoal, com o tema e a cor do usuário. Ele diz o que será feito, oferece **Cancelar** e devolve o foco ao botão de origem.
- Itens que abrem detalhes, como as categorias, os tipos e os detalhes de um lançamento no Extrato, usam `Collapsible` com um botão que indica se está aberto.
- Os resultados das ações aparecem em `Alert`: sucesso no estilo padrão, falha no estilo destrutivo. Os erros de campo ficam junto ao campo correspondente.
- Exceção justificada: a cor personalizada usa o seletor nativo do navegador, porque o shadcn/ui não oferece seletor de cor.
- Em toda a plataforma, os botões têm formato de pílula e os cartões têm cantos mais arredondados, como no layout de referência. As variantes `dark:` dos componentes seguem o tema escolhido no Fluxo (`data-theme`), e não o tema do sistema operacional.

## Integridade financeira

- Valores são inteiros em centavos no formulário, no servidor e no banco. A conversão do texto digitado é feita por manipulação de dígitos, sem multiplicar números de ponto flutuante. A formatação usa BRL em português do Brasil.
- O mês atual é calculado no fuso America/Sao_Paulo. A competência é mês/ano. Internamente ela é guardada como o primeiro dia do mês, e o banco rejeita outros dias.
- Cada lançamento gera no máximo uma ocorrência por competência, calculada a partir da regra salva. Consultar vários períodos não cria registros. Parcelas só aparecem entre a primeira e a última competência do plano, e recorrências só a partir da competência inicial.
- Dashboard e Extrato usam o mesmo cálculo mensal. Toda gravação revalida as duas páginas.
- **Leitura por período:** cada página lê do banco só os lançamentos que podem ocorrer no período que exibe. O Dashboard lê os 12 meses do histórico mais o mês da previsão, o Extrato de um mês lê só aquele mês, e o histórico anual lê tudo, porque lista todos os anos com lançamentos. Um lançamento entra quando começa até o último mês do período e, além disso, começa dentro dele, termina depois do início ou é uma série sem fim definido. Parcelamentos sem fim gravado entram mesmo já concluídos, o que só traz linhas a mais, nunca a menos. A regra fica em `entryMayOccurIn` e o filtro equivalente da consulta em `entryPeriodFilters`, ambos em `lib/personal/period.ts`.
  - **Critério de aceite:** para cada mês do período, os totais e as ocorrências calculados com os lançamentos filtrados são idênticos aos calculados com o histórico completo (`financial-period.test.mjs`).
  - **Casos de erro:** um período inválido (mês fora de 1900-01 a 9999-12 ou início depois do fim) é recusado antes da consulta. Nos extremos do calendário, o período do Dashboard é limitado a 1900-01 e 9999-12.
- Alterações que valem "deste mês em diante" e encerramentos preservam as competências anteriores.
- Um parcelamento é um único registro com total e quantidade. As parcelas são derivadas dele, por isso não há gravação parcial. Alterações de séries e a substituição de categorias rodam numa única função transacional do banco.

## Personalização da aparência

Cada conta tem preferências visuais próprias, gravadas no espaço pessoal do Supabase. Elas são lidas no servidor a cada página privada, por isso acompanham o usuário em qualquer dispositivo e voltam automaticamente após o login. A preferência de **Ocultar valores** continua sendo deste navegador.

### Tema

- Os temas disponíveis são **Escuro** e **Claro**. Uma conta nova começa no tema escuro. Contas que usavam a opção antiga "seguir o dispositivo" passam para o escuro.
- O cabeçalho do Dashboard, do Extrato e de Configurações tem um botão de alternância rápida. Ele mostra o sol no tema escuro, para ativar o claro, e a lua no tema claro, para ativar o escuro. O rótulo acessível informa o tema que será ativado.
- Em **Configurações → Aparência**, o mesmo tema pode ser escolhido num seletor de duas opções operável por teclado.
- O tema claro segue a referência mobile aprovada: fundo verde-limão suave em degradê a partir do topo, cartões brancos, texto quase preto, receitas em verde-oliva e despesas em vermelho. Todos os textos têm contraste mínimo de 4,5:1, e as bordas de campos têm 3:1. O tema escuro mantém as cores atuais.

### Cor principal

- Seis cores predefinidas aparecem em seletores circulares lado a lado: **Verde-limão** (`#a3e635`, padrão), **Esmeralda**, **Azul**, **Violeta**, **Rosa** e **Laranja**. Ao lado delas, um seletor circular de cor personalizada aceita qualquer cor. Cada opção tem nome acessível, e a escolhida fica marcada.
- A cor é aplicada aos elementos de destaque: botões principais, item ativo da navegação, marca do Fluxo no cabeçalho e seleções. Os indicadores financeiros mantêm as cores próprias de receita, despesa e saldo.
- O texto sobre a cor principal usa preto ou branco, o que tiver mais contraste. Quando a cor aparece como texto, ela é escurecida no tema claro ou clareada no escuro até atingir contraste de pelo menos 4,5:1 com o fundo dos cards.
- Contas que mantinham a cor padrão anterior (`#19654c`) passam para o verde-limão.

### Transparência dos cards

- Um controle deslizante ajusta, de 1 em 1 ponto, a opacidade do fundo dos cards entre 40% e 100%. O mínimo de 40% preserva a leitura sobre imagens. O padrão é 100%, e **Restaurar padrão** volta a esse valor.
- Somente a cor de fundo dos cards muda. Textos, ícones, valores e bordas continuam opacos.

### Gravação automática

- Tema, cor e transparência mudam a interface no mesmo instante e são gravados automaticamente, sem botão de salvar. Mudanças seguidas, como arrastar o controle, são agrupadas numa única gravação depois de uma pausa curta.
- A seção **Aparência** informa **Salvando…** e **Preferências salvas**. Se a gravação falhar, a interface volta aos últimos valores salvos e mostra uma mensagem em português, perto do controle usado.

### Imagem de fundo

- O usuário escolhe uma imagem da galeria ou do dispositivo. O navegador lê a imagem, reduz o maior lado para até 2560 px e a converte para JPEG de até 2 MB antes do envio. Arquivos que o navegador não consegue ler recebem uma mensagem de erro.
- Antes de aplicar, a imagem aparece numa prévia e também como fundo da página atual. **Aplicar como fundo** envia e grava a imagem. **Cancelar** descarta a prévia sem alterar o fundo salvo.
- Com uma imagem salva, a seção mostra sua miniatura, permite trocá-la pelo mesmo fluxo e oferece **Remover imagem**. Após confirmação, a remoção apaga o arquivo e restaura o fundo padrão do tema.
- A imagem cobre toda a área visível, centralizada e sem distorção, em telas pequenas e grandes. O fundo fica fixo atrás do conteúdo, com uma camada da cor do tema para preservar a leitura.
- O arquivo fica no bucket privado `personal-backgrounds`, em `<UUID do dono>/background`. O servidor confere tipo, tamanho e assinatura do arquivo. A leitura passa por `/configuracoes/fundo`, que exige sessão e responde sem cache compartilhado. A política de Storage impede ler, gravar ou apagar a imagem de outra conta.

### Critérios de aceitação da aparência

- Numa conta nova, o primeiro acesso abre no tema escuro com o verde-limão.
- O botão sol/lua troca o tema na hora. Ao recarregar a página ou entrar em outro dispositivo, o tema escolhido é mantido.
- Escolher uma predefinição ou uma cor personalizada muda imediatamente os destaques, e o texto sobre a cor continua legível nos dois temas.
- Arrastar o controle de transparência atualiza os cards em tempo real, e a prévia mostra o efeito sobre a imagem. **Restaurar padrão** volta a 100%. O valor é salvo sem clique adicional.
- Enviar, trocar e remover a imagem funciona. Cancelar a prévia preserva o fundo anterior. Uma imagem de outra conta continua inacessível.
- Valores fora das regras são rejeitados pelo servidor e pelo banco. Uma falha de rede ou de gravação mostra a mensagem e restaura os valores salvos.

## Segurança e persistência

- **Serviços:** Supabase Auth faz o login com Google (e por e-mail e senha). Supabase Database guarda os dados financeiros e as preferências. Supabase Storage guarda a imagem de fundo no bucket privado `personal-backgrounds`, limitado a JPEG, PNG e WebP de até 2 MB.
- **RLS:** toda tabela do schema `public` tem RLS e a política `owner_access`, restrita ao papel `authenticated` e à condição `auth.uid() = user_id` na leitura e na gravação. O papel `anon` não tem permissão em nenhuma tabela. A política de Storage só permite o caminho `<UUID da sessão>/background`.
- **Dono derivado da sessão:** páginas, Server Actions e a rota da imagem obtêm o usuário com `supabase.auth.getUser()` no servidor. Nenhum formulário envia o dono. O servidor grava o `user_id` da sessão, a coluna usa `auth.uid()` como padrão e a política rejeita qualquer outro valor.
- **Validação no servidor:** toda Server Action valida a entrada com zod antes de gravar. O banco repete as regras com restrições, chaves estrangeiras compostas e gatilhos, então um envio que contorne a interface também é rejeitado.
- **Credenciais:** o navegador recebe apenas a URL do projeto e a chave publicável. As URLs do Postgres ficam só no servidor (`server-only`) e na Vercel como variáveis sensíveis. Não há chave `service_role` no projeto. As funções do banco não usam `SECURITY DEFINER`, têm `search_path` vazio e não podem ser executadas por `anon`.
- **Rotas privadas:** Dashboard, Extrato, Novo lançamento e Configurações exigem sessão e levam ao login. O `proxy` renova a sessão nessas rotas e responde com `Cache-Control: private, no-store`. A rota da imagem responde 401 sem sessão. Cada Server Action verifica a sessão por conta própria.
- **Sincronização:** dados e preferências visuais ficam no banco e são lidos no servidor a cada página, por isso aparecem iguais em qualquer dispositivo. A única exceção é **Ocultar valores**, que por decisão de privacidade vale só para o navegador em uso.
- **Isolamento das preferências:** cada conta tem a própria linha em `personal_workspaces` e o próprio arquivo de imagem. Alterações usam o `user_id` da sessão e a política impede atingir ou assumir a linha de outra conta.

- **Cabeçalhos de segurança:** todas as respostas levam `Content-Security-Policy` (só o próprio site, o Supabase e as fotos do Google; `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sem câmera, microfone, localização e pagamentos, `Cross-Origin-Opener-Policy: same-origin` e, fora do desenvolvimento, HSTS. A política fica em `lib/security/headers.ts` e é aplicada pelo `next.config.ts`. O CSP não usa nonce, porque um nonce por requisição tornaria todas as páginas dinâmicas e é incompatível com o pré-render parcial. Por isso scripts e estilos inline continuam permitidos.

### Verificação

- `supabase/tests/personal_security_baseline.sql` só lê o banco e pode rodar em produção. Ele falha se houver tabela sem RLS ou sem a política do dono, permissão para `anon`, função insegura, ou bucket e política de Storage fora do padrão.
- Os demais testes em `supabase/tests/` exercitam o isolamento com duas identidades. `npm run db:test` roda todos numa réplica local (PGlite) com as migrações aplicadas, também no CI.

## Banco de dados com Prisma

**Objetivo:** o Prisma controla o esquema do banco. Os modelos ficam em `prisma/schema.prisma` e as migrações em `prisma/migrations/`, e o banco de produção segue o histórico do Prisma Migrate.

- **Modelos:** os seis modelos do espaço pessoal (`public`) foram lidos do banco pelo `prisma db pull`. `auth.users` entra como modelo parcial, só com a chave usada pelas referências, porque o Supabase Auth gerencia essa tabela.
- **SQL revisado:** cada migração é SQL. O que o Prisma não modela (RLS, políticas, permissões, funções, gatilhos, restrições `check`, índices de expressão e Storage) fica no SQL da migração.
- **Histórico:** a tabela `_prisma_migrations` fica no esquema próprio `prisma_migrations` (parâmetro `schema` da URL do Prisma Migrate), fora do `public` exposto pela API do Supabase. `anon` e `authenticated` não têm acesso a ele.
- **Conexão:** migrações usam `DIRECT_URL`, a conexão de sessão (porta 5432), porque o pooler de transação não atende o motor de esquema. O app continua acessando os dados pelo Supabase com a sessão do usuário e RLS. O Prisma Client fica para tarefas administrativas.
- **Banco existente:** a produção recebe um baseline: as duas migrações já aplicadas são registradas como aplicadas, sem rodar o SQL de novo e sem tocar nos dados.
- **Nova migração:** altere `schema.prisma`, gere o SQL com `npm run db:diff`, crie `prisma/migrations/<data>_<nome>/migration.sql` com esse SQL mais as regras de RLS e permissões, e confirme com `npm run db:check` e `npm run db:test`. Em produção, a migração é aplicada pelo workflow manual **Migrações do banco** (`prisma migrate deploy`), depois de aprovada e antes do deploy do código que depende dela.

**Critérios de aceite:** `npm run db:check` não encontra diferença entre o `schema.prisma` e as migrações, e falha com código 2 quando um modelo muda sem migração; `npm run db:test` passa os cinco testes SQL; depois do baseline, `prisma migrate status` responde que o banco está em dia.

**Casos de erro:** `migrate deploy` num banco sem histórico recusa com P3005, e por isso a produção precisa do baseline antes. Uma migração editada depois de aplicada muda o checksum e aparece no `migrate status`. As migrações ficam em LF (`.gitattributes`) para o checksum ser o mesmo no Windows e no CI. Sem `DIRECT_URL`, os comandos de migração não alcançam a produção, e o workflow falha antes de aplicar qualquer coisa.

## Critérios de aceite da entrega

A implementação está concluída quando todos os itens abaixo forem atendidos. A coluna **Evidência** indica onde cada item é garantido e como é verificado.

| Critério | Evidência |
| --- | --- |
| Entrar com a conta Google | `signInWithOAuth` em `app/login/login-form.tsx`, retorno por `/auth/callback`. O login por e-mail e senha continua disponível. Validado em produção pelo usuário. |
| Perfil criado no primeiro acesso | O layout privado chama `ensure_personal_workspace`, que é idempotente. Contas anteriores à migração recebem o espaço no próximo acesso. |
| Sessão ativa ao reabrir, enquanto válida | Cookies do Supabase SSR, renovados pelo `proxy` nas rotas privadas. |
| Cada usuário acessa só os próprios dados | RLS `owner_access`, dono derivado da sessão e chaves compostas. `personal_security_baseline.sql` passa em produção, e os testes de isolamento usam duas identidades. |
| Receitas únicas e recorrentes | Tela **Novo lançamento**. `entry-behavior-matrix.test.mjs`. |
| Despesas únicas, recorrentes e parceladas | Tela **Novo lançamento**. `entry-behavior-matrix.test.mjs`. |
| Lançamentos sem informar o dia | Competência `AAAA-MM`. O formulário e o modelo não têm campo de dia. |
| Recorrências sem data final | `ends_on` é opcional. A ocorrência mensal é testada por 120 meses. |
| Parcelas distribuídas entre os meses | `installmentPlan`: as parcelas somam exatamente o total e o resto vai para a última. `financial-integrity.test.mjs`. |
| Saldo mensal correto | Receitas menos despesas, em centavos. `personal-period.test.mjs` e `financial-integrity.test.mjs`. |
| Navegação entre competências com valores corretos | `?mes=AAAA-MM` no Dashboard e no Extrato. As ocorrências são calculadas a cada consulta e não há recorrência antes do início. |
| Extrato consulta, edita e exclui | `statement-entries.tsx`, com alcance mês, a partir deste mês ou série inteira. |
| Tipos filtrados por Receita ou Despesa | `EntryFields` filtra por `direction`, e o banco rejeita um tipo de outra direção. |
| Categorias e tipos personalizáveis | **Configurações**: criar, renomear, desativar, substituir e excluir. |
| Configurações visuais individuais e persistentes | Linha própria em `personal_workspaces`, lida no servidor e protegida por RLS. |
| Cores, fundo e transparência | **Configurações > Aparência**: cor principal, imagem de fundo e transparência dos cards. |
| Uso adequado no celular | Menu inferior abaixo de 768 px, teclado numérico, áreas de toque e `interactive-widget`. Validado pelo usuário. |
| Sair pelas configurações | **Configurações > Sair** encerra a sessão deste navegador e volta ao login. |
| Sem Google Apps Script ou Google Planilhas | Nenhuma dependência, chamada ou referência a essas ferramentas no código. Dados no PostgreSQL do Supabase. |

## Diretriz de implementação

- Ao implementar um recurso do [backlog de evolução](backlog.md), aplique a política de lançamento em **Beta** desde a primeira liberação para usuários. Marque a novidade nos acessos e na tela de uso. A retirada do selo depende da validação e aprovação registradas no backlog.
- Antes de implementar, compare a regra com o que já existe em rotas, componentes, módulos de `lib/personal`, tabelas, funções do banco e autenticação. Implemente só o que falta ou o que diverge da regra.
- Reaproveite os padrões do projeto: componentes do shadcn/ui, Server Actions com validação zod, sessão derivada no servidor, RLS por `user_id` e valores em centavos.
- Mudanças no banco começam no Prisma (`prisma/schema.prisma`) e entram como novas migrações SQL em `prisma/migrations/`, compatíveis com os dados existentes. Converta os valores antigos em vez de apagá-los. Não edite uma migração já aplicada em produção.
- Mantenha a identidade visual do Fluxo e o escopo financeiro descrito aqui: receitas, despesas, recorrências, parcelas, saldo mensal, extrato, categorias e tipos. As metas de reserva registram valores já separados pelo usuário e preservam o saldo mensal. Orçamentos, contas bancárias, cartões e investimentos como funcionalidade ficam fora do escopo.

## Publicação e verificação

Após aprovação, aplique as migrações pendentes do Prisma (workflow **Migrações do banco**) antes de publicar o Next.js. A página privada depende das tabelas e do bucket definidos nelas. O Prisma fica fora das consultas desse módulo. As páginas e ações usam o cliente Supabase com a sessão do usuário, e o banco valida a propriedade com `auth.uid()`.

Os testes SQL em `supabase/tests/` usam identidades fictícias em transações revertidas. `npm run db:test` os executa numa réplica local com as migrações aplicadas, e o CI repete isso a cada push. Para a validação final do deploy, entre com duas contas Google de teste em navegadores ou perfis distintos, crie registros e aparência diferentes em cada um, reabra o navegador e confirme que cada pessoa vê apenas o próprio espaço. Encerre a sessão de uma conta e confira que a outra continua ativa.
