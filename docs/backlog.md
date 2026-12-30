# Backlog de evolução do Fluxo

Pesquisa de 28/12/2026 · Estado inicial de todos os itens: **Backlog**.

**Primeira entrega recomendada:** mostrar quanto dos próximos meses já está comprometido e permitir testar uma compra parcelada antes de registrá-la. A pessoa consegue decidir se a compra cabe no fluxo mensal usando os lançamentos que já cadastrou.

Este documento ordena propostas. Cada item precisa de aprovação para entrar em desenvolvimento. A [especificação do espaço financeiro pessoal](espaco-financeiro-pessoal.md) continua valendo para o produto atual.

## O que a pesquisa sugere

O Fluxo já calcula o mês seguinte, mostra gráficos históricos de 6 ou 12 meses e permite consultar e alterar cada ocorrência no Extrato. A oportunidade é comparar vários meses futuros e experimentar mudanças com segurança. As fontes abaixo descrevem funcionalidades dos produtos. A prioridade proposta para o Fluxo é uma hipótese a validar com usuários.

| Referência e evidência | Decisão para o Fluxo |
| --- | --- |
| [Actual Budget — previsão de saldo](https://actualbudget.org/docs/experimental/balance-forecast-report/) simula ocorrências futuras até o fim do horizonte escolhido e identifica possíveis faltas de dinheiro. O relatório é experimental. | Projetar os resultados mensais com as regras de parcelas e recorrências do Fluxo. Mostrar a origem de cada valor e distinguir projeção de dinheiro disponível no banco. |
| [Mobills — compras parceladas](https://ajuda.mobills.com.br/artigo/44243003508123-como-criar-uma-transacao-parcelada-no-cartao-de-credito-manu.html) distribui as parcelas entre faturas futuras. [Monarch — recorrências](https://help.monarch.com/hc/en-us/articles/4890751141908-Tracking-Recurring-Expenses-and-Bills) permite revisar cobranças recorrentes em lista ou calendário. | Reunir compromissos e parcelas por competência. Mostrar qual compra termina em cada mês sem exigir cadastro de cartão ou dia de vencimento. |
| [Organizze — relatório de despesas e receitas](https://ajuda.organizze.com.br/hc/pt-br/articles/5995388908307-Web-Relat%C3%B3rios-Relat%C3%B3rio-de-despesas-x-receitas) permite considerar pendências. O produto também oferece [exportação por período](https://ajuda.organizze.com.br/hc/pt-br/articles/5994285582611-Web-Lan%C3%A7amentos-Exportar-lan%C3%A7amentos-backup). | Criar uma conferência mensal opcional e exportar a seleção do Extrato. Preservar o cálculo atual por competência. |
| [Actual Budget — importação](https://actualbudget.org/docs/transactions/importing/) associa registros importados aos já existentes. [Mobills — limitações do OFX](https://ajuda.mobills.com.br/artigo/360052620713-nao-consigo-importar-arquivos-ofx.html) documenta incompatibilidades entre arquivos de diferentes origens. | Começar por CSV com revisão, prevenção de duplicatas e reversão. Validar arquivos OFX de origens diferentes antes de ampliar os formatos. |
| [Monarch — regras de classificação](https://help.monarch.com/hc/en-us/articles/360048393372-Transaction-Rules) permite definir condições, ordenar regras e decidir se elas alcançam transações antigas. | Sugerir categorias e tipos somente em itens novos, com prévia e confirmação. |
| [YNAB — metas](https://support.ynab.com/how-to-use-targets-rk5kkI9ks) permite definir valores e frequências de reserva. [Organizze — contas, cartões e conexão bancária](https://www.organizze.com.br/) reúne serviços bancários e registros manuais. | Validar a demanda em uma etapa separada. Metas, contas e cartões exigem uma decisão explícita de ampliação do escopo. |

## Como priorizar

- **P0** prepara ou compõe a primeira entrega. **P1** melhora a conferência e a autonomia. **P2** depende da validação de uma entrega anterior ou de uma nova decisão de produto.
- **Porte P** indica uma alteração localizada. **M** envolve mais de uma tela ou regra de domínio. **G** envolve persistência, processamento de arquivos ou integração. Os portes orientam a ordem de execução e ainda precisam de estimativas por tarefa.
- Antes de iniciar cada etapa, escolha um item, registre quem responde por ele, valide a hipótese com usuários e detalhe a especificação. Atualize o estado neste arquivo e anexe as evidências de teste à revisão.

## Etapa 0 — Preparar o Beta

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-00 | P0 · P | **Selo Beta.** Reutilizar o `Badge` do shadcn/ui em `components/ui/badge.tsx` com um estado central por recurso. Um teste deve mostrar o selo em todos os pontos de acesso e no destino de um recurso em Beta, e ocultá-lo para um recurso estável. |
| FLX-01 | P0 · M | **Acesso e comentários.** Liberar cada Beta ativo para todas as contas autenticadas, atuais e futuras. Permitir comentar com prévia e cancelamento. Testar a privacidade do histórico e o bloqueio de visitantes. A desativação do piloto deve preservar os registros. |

### Regra obrigatória para todas as entregas futuras

1. **Backlog → Em desenvolvimento → Beta → Estável.** Um recurso também pode ser **Suspenso**. O planejamento sozinho não exibe selo. Toda novidade deste backlog começa em **Beta** na primeira liberação aos usuários, inclusive integrações e serviços opcionais.
2. Mostrar o texto **Beta** junto ao nome no menu, atalho, cartão ou botão que abre a novidade e no título da tela, painel ou diálogo de destino. Quando a novidade for uma ação dentro de uma tela estável, marcar somente essa ação e sua interface. Exemplo: **Simular compra** `Beta` dentro do Dashboard.
3. Integrar novidades ao fluxo normal de todas as contas. O selo Beta é a única distinção visual. Oferecer comentários no próprio contexto do recurso. No celular e no computador, o selo fica legível nos temas claro e escuro, com texto acessível ao leitor de tela. O estado deve ser compreensível sem depender de cor ou de passar o mouse.
4. Controlar acesso no servidor por recurso para todas as contas autenticadas. Uma funcionalidade suspensa deixa de aceitar operações novas. Preservar leitura e recuperação dos dados já salvos por um caminho seguro. Testar a suspensão antes da abertura do piloto.
5. Na revisão, registrar o ID, o estado, os locais em que o selo aparece, o público, o responsável e a data de reavaliação. Proposta para sair do Beta: duas semanas de uso, cinco participantes que concluíram a tarefa, testes de aceite e regressão aprovados, zero falhas abertas de isolamento, perda, duplicação ou cálculo incorreto e aprovação explícita do responsável pelo produto. Ao promover, remover o selo em todos os pontos pelo mesmo estado central. O tempo decorrido sozinho não promove o recurso.

### Aceite técnico do FLX-00

O objetivo é identificar cada funcionalidade em teste de maneira consistente. O ID do backlog é a chave do estado de lançamento. Cada acesso e seu destino usam o mesmo ID. Um item em **Backlog**, **Em desenvolvimento**, **Suspenso** ou **Estável** fica sem selo. Um recurso desconhecido deve ser rejeitado na tipagem. A ausência de um ID em um acesso existente mantém sua apresentação atual.

Verificar com um recurso de teste no menu, em um atalho, cartão, botão e título. Ao mudar somente o estado de Beta para Estável, todos os selos devem desaparecer. Trocar o tema e reduzir a largura da tela devem manter a leitura do texto e o foco do controle que contém o selo. O selo é informativo. A liberação por recurso e o recebimento de comentários pertencem ao FLX-01.

**Como integrar:** cadastre o ID em `lib/feature-releases.ts`. Mantenha o estado em `backlog` ou `development` até o piloto. Na primeira liberação, mude-o para `beta`. Para um destino do menu pessoal, informe `feature` em `destinations` para marcar tanto o menu superior quanto o inferior e o título comum. Em atalhos, ações e títulos próprios, coloque `<FeatureBadge feature="FLX-04" />` ao lado do nome, substituindo o ID pelo do recurso. Se o controle tiver `aria-label` próprio, inclua a condição Beta no nome acessível usando `featureStage`. Para promover o item após aprovação, altere o estado para `stable`. Para suspender, use `suspended` e aplique o bloqueio previsto no FLX-01.

### Aceite técnico do FLX-01

**Objetivo:** toda conta autenticada, atual ou futura, pode testar cada Beta ativo e comentar sem cadastro individual. A sessão determina o autor e o espaço financeiro consultado.

**Aceite:** duas contas distintas abrem FLX-01 e FLX-02 e podem comentar em ambos. Cada pessoa pode revisar, cancelar ou confirmar o envio e consultar seus 20 comentários mais recentes em Configurações, inclusive após suspensão. Somente a própria conta e a equipe autorizada podem consultar o texto. Preservar os comentários existentes e o isolamento financeiro.

**Falhas:** bloquear visitantes, recursos desconhecidos ou suspensos, autoria forjada e alterações da lista de recursos pelo participante. Ao suspender, barrar novos envios inclusive por API direta. Orientar junto ao campo sobre textos vazios, só com espaços ou acima de 500 caracteres. Preservar o rascunho se a gravação falhar.

#### Operação dos Betas

Aplicar a migração `20261229120000_beta_all_accounts` antes de publicar a aplicação. Remover a tabela de convites após transferir as referências dos comentários para o autor e o recurso. A tabela `beta_features` registra uma linha por recurso. O Dashboard abre **Compromissos futuros** em `/dashboard/compromissos`. Em **Configurações → Comentários**, enviar uma sugestão geral e consultar o histórico. A previsão também recebe comentários diretamente. A equipe autorizada consulta os comentários pelo ID do recurso no banco.

Para incluir um Beta, registrar ID e título em `lib/beta/model.ts`, configurar o estágio `beta` em `lib/feature-releases.ts` e inserir o ID ativo em `public.beta_features` por migração. O estágio `beta` ou `stable` libera o fluxo normal. Somente `beta` exibe o selo. Validar o recurso e a sessão ao enviar comentários. Para suspender, bloquear os novos comentários no banco antes de publicar o estágio `suspended`. Para retomar, restaurar o estágio `beta` e ativar a mesma linha.

```sql
update public.beta_features set active = false where feature_id = 'FLX-02';
```

## Etapa 1 — Antecipar os próximos meses

**Objetivo:** responder se uma nova despesa cabe no planejamento. Começar após FLX-00 e FLX-01.

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-02 | P0 · M | **Compromissos futuros.** Listar por mês as despesas recorrentes e parceladas dos próximos 3, 6 ou 12 meses. Abrir a ocorrência correta no Extrato. Mostrar a posição e o mês da última parcela, respeitando exclusões, encerramentos e alterações pontuais. |
| FLX-03 | P0 · M | **Projeção mensal.** Usar o cálculo de FLX-02 com receitas e despesas para destacar o primeiro mês com resultado negativo. Exibir as movimentações que explicam o resultado. Com zero receitas cadastradas, mostrar o valor previsto e a ausência de receitas. Respeitar **Ocultar valores**. |
| FLX-04 | P0 · M | **Simular compra.** Sobre FLX-03, comparar o cenário atual com uma despesa única ou parcelada. Mostrar as diferenças no saldo de cada mês. Cancelar descarta o cenário. Confirmar abre **Novo lançamento** preenchido para revisão. Só o envio final grava a compra, uma única vez. |

### Aceite técnico do FLX-02

O piloto **Compromissos futuros** reúne despesas recorrentes e parcelas por competência. A consulta começa no mês seguinte ao atual em São Paulo. Ela abre em três meses e permite escolher seis ou doze. Um prazo ausente, repetido ou inválido volta para três. O último mês permitido é dezembro de 9999.

- No Dashboard, toda conta autenticada abre **Compromissos futuros** diretamente. Validar a sessão e o estágio no servidor, inclusive ao trocar o período. Bloquear visitantes e recursos suspensos. Mostrar o selo Beta no acesso e no título e oferecer comentários vinculados ao FLX-02.
- Aplicar as regras do Extrato a cada competência. Ignorar receitas e despesas únicas. Mostrar cada mês uma vez, inclusive sem compromissos, com o total em centavos. O resultado reúne somente compromissos cadastrados. A opção **Ocultar valores** do Dashboard também oculta esses totais e os valores individuais.
- Em compras parceladas, exibir o número da parcela, a quantidade do plano e a competência da última parcela mantida, mesmo que seja posterior à janela em consulta. Parcelas removidas mantêm a numeração das demais. O link de cada linha abre os detalhes da ocorrência pelo ID da série e mês. Se ela já tiver sido excluída, avisar no Extrato e manter a consulta do mês.
- A consulta é somente leitura. Em erro ao buscar movimentações, exibir a recuperação de erro do espaço pessoal. Nenhuma projeção cria lançamentos ou altera o histórico.

**Caso de referência:** uma compra de R$ 1.200,03 em quatro parcelas iniciada em novembro reduz os resultados de novembro, dezembro e janeiro em R$ 300,00 cada e o de fevereiro em R$ 300,03. Março mantém o resultado anterior. Conferir também uma recorrência encerrada e uma parcela excluída.

**Decisão para avançar:** em um teste com cinco participantes, pelo menos quatro devem identificar o mês mais apertado e simular a compra sem ajuda. Conferir que nenhuma simulação cancelada alterou o Extrato.

### Aceite técnico do FLX-03

**Objetivo:** mostrar em qual mês as despesas cadastradas superam as receitas. Em **Dashboard → Projeção mensal**, todas as contas autenticadas usam a função com selo Beta e podem comentar sobre a projeção.

- Compartilhar a janela do FLX-02 (3, 6 ou 12 meses a partir do próximo mês em São Paulo) e o cálculo em centavos do Extrato. Incluir receitas e despesas avulsas, recorrentes e parceladas, respeitando ajustes, exclusões e encerramentos. Cada saldo é independente e corresponde às receitas menos as despesas do mês.
- Destacar o primeiro saldo estritamente negativo em ordem cronológica e abrir seus detalhes. Em cada mês, mostrar totais e permitir conferir ocorrências no Extrato. Identificar meses sem receitas, meses vazios e períodos sem déficit. Quando **Ocultar valores** estiver ativo, mascarar totais e itens e omitir sinais, comparações e destaques de déficit.
- Restringir as leituras ao usuário da sessão. Visitantes voltam ao login. Um recurso suspenso volta ao Dashboard. Falhas de consulta usam o erro do espaço pessoal. A projeção não grava lançamentos.
- Testar virada de ano, arredondamento da parcela final, alterações pontuais e futuras, ausência de receitas, saldo zero, privacidade e troca de conta. Conferir se o primeiro saldo negativo fica visível ao abrir o período.

### Aceite técnico do FLX-04

**Objetivo:** na Projeção mensal, antecipar quanto uma despesa avulsa ou parcelada mudaria o saldo de cada mês. Todas as contas autenticadas usam a ação **Simular compra** com selo Beta. A função segue o período e a preferência de privacidade da projeção.

- Usar a despesa, a competência, a descrição, a moeda e as regras de parcelas de Novo lançamento. Selecionar um início dentro do período. O mesmo cálculo em centavos distribui o resto na última parcela. Exibir o saldo atual, a despesa simulada e o saldo com a compra para cada mês, inclusive os que ficam iguais. Sinalizar parcelas fora da janela e o primeiro mês que passa a ficar negativo.
- A simulação fica em memória na aba e na sessão da conta. Calcular, ajustar, cancelar, navegar e abrir a revisão não gravam lançamentos. Valores e descrições ficam fora da URL. Com valores ocultos, bloquear a comparação e a exposição dos saldos. Bloquear visitantes, contas trocadas e recurso suspenso. Falha de leitura preserva o tratamento de erro do espaço pessoal.
- Confirmar a simulação abre **Novo lançamento** como despesa editável com o valor integral e o plano. A pessoa pode desistir, corrigir ou salvar. Salvar revalida no servidor, deriva a conta da sessão e usa um identificador estável contra envio repetido. Um erro preserva a revisão. Recarregar ou trocar de conta descarta o rascunho, com opção para voltar à projeção. Atualizar o Extrato e as previsões após salvar.
- Rejeitar valor inválido, parcelas fracionárias, mês fora da janela, estouro do calendário e planos sem pelo menos um centavo por parcela. Verificar teclado, celular, desktop, troca de conta, privacidade, cancelamento, período de 3/6/12 meses, virada do ano e duplo envio.

## Etapa 2 — Conferir e guardar os dados

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-05 | P1 · P | **Exportar o Extrato em CSV.** Respeitar os filtros atuais, a competência de cada ocorrência, a moeda e a numeração das parcelas. Conferir o total em centavos, neutralizar fórmulas em textos e avisar que o arquivo contém valores mesmo com a tela mascarada. Pode começar após a etapa 0. |
| FLX-06 | P1 · M | **Conferência do mês.** Permitir marcar e desmarcar uma ocorrência como paga ou recebida e filtrar pendências. Um registro antigo começa como “A conferir”. A marcação é individual por série e competência. Mostrar separadamente os valores confirmados e o saldo mensal já existente. |
| FLX-07 | P1 · M | **Resumo de fechamento.** Após FLX-06, reunir pendências, maiores variações de categorias e compromissos seguintes. Cada diferença deve levar ao Extrato correspondente. Reabrir o resumo após uma correção atualiza os totais e mantém o histórico editável. |

### Aceite técnico do FLX-07

**Objetivo:** revisar o mês escolhido no Dashboard, corrigir lançamentos pelo Extrato e consultar os totais atualizados ao retornar. Todas as contas autenticadas terão acesso ao Beta e poderão comentar.

- Calcular em centavos o saldo do mês, o saldo confirmado e a diferença entre ambos. Mostrar receitas e despesas pendentes separadamente e abrir o Extrato com a natureza, o período e a conferência correspondentes. Receitas e despesas que se compensam ainda contam como pendências.
- Comparar despesas por categoria com o mês imediatamente anterior, inclusive na virada do ano. Exibir até cinco variações não nulas, ordenadas pela magnitude em centavos e depois pelo nome. Incluir categorias novas, gastos que zeraram e “Sem categoria”. Cada valor abre a seleção daquele mês e categoria no Extrato.
- Mostrar somente despesas recorrentes e parcelas do mês seguinte, respeitando ajustes, exclusões e arredondamento. Cada compromisso abre sua ocorrência no Extrato. Respeitar os limites do calendário.
- Manter o histórico editável e recalcular após ajustes e confirmações. Respeitar a sessão, RLS e a ocultação de valores. Tratar períodos vazios, consultas inválidas e falhas de leitura. Verificar o uso por teclado, telas estreitas e grandes e os links entre meses.

### Aceite técnico do FLX-06

**Objetivo:** conferir pagamentos e recebimentos no Extrato mensal ou histórico e acompanhar o saldo confirmado do mês no Dashboard. Disponível a todas as contas com selo Beta e comentários.

- Cada conta confirma ou desfaz uma ocorrência por lançamento e competência. Ausência de confirmação significa “A conferir”, inclusive para dados antigos. Repetir a operação preserva o resultado.
- Usar o valor vigente da ocorrência, após ajustes e arredondamento. Preservar a confirmação nas edições da mesma competência. Ao remover a ocorrência, limpar sua confirmação. Não afetar os demais meses.
- Exibir receitas recebidas, despesas pagas, saldo confirmado e contagem de pendências, respeitando a ocultação de valores. Preservar o saldo mensal e as projeções. Combinar o filtro de conferência com os existentes e exportar apenas a seleção exibida.
- Bloquear contas trocadas, ocorrências inexistentes e acessos cruzados com validação no servidor, RLS e chave composta. Exibir falhas e permitir nova tentativa. Testar as duas naturezas, parcelas, recorrências, exclusão, navegação por teclado e telas estreitas.

### Aceite técnico do FLX-05

**Objetivo:** baixar em **Extrato → Exportar CSV** exatamente as ocorrências exibidas pela conta autenticada, na mesma ordem e competência. Oferecer o recurso no fluxo normal para todas as contas, com selo Beta e comentários vinculados ao FLX-05.

- Usar a seleção já aplicada pelo servidor ao mês ou ano do Histórico. Respeitar natureza, modalidade, categoria, tipo e busca por descrição, inclusive “sem categoria”, ajustes individuais, exclusões, recorrências e arredondamento na última parcela. Alterações em filtros pendentes só afetam o arquivo depois de aplicadas.
- Informar período e número de linhas antes do download e pedir confirmação explícita. Avisar que o arquivo contém os valores reais mesmo com **Ocultar valores** ativo. Não expor saldos na confirmação quando o mascaramento estiver ativo. Cancelar ou pressionar Esc não gera arquivo. Desativar a ação se a lista estiver vazia. Em caso de erro de acesso, falha no download ou troca de conta, informar como recuperar e permitir nova tentativa.
- Gerar no navegador um arquivo UTF-8 com BOM, separação por ponto e vírgula, registros CRLF, moeda BRL e decimais com vírgula. Uma linha por ocorrência, com competência AAAA-MM, descrição, natureza, categoria, tipo, modalidade, parcela atual, quantidade de parcelas e valor com sinal. O saldo é a soma dos centavos das receitas menos as despesas. O arquivo não contém identificadores internos. Escapar aspas, quebras de linha e delimitadores e proteger textos que planilhas possam interpretar como fórmulas.
- Confirmar a identidade no servidor a cada exportação. Bloquear sessões expiradas ou trocadas e recursos suspensos. A geração usa somente as linhas da leitura pessoal com RLS. Não guardar cópia, registrar valores em logs ou criar movimentações. Conferir isolamento de contas, teclado, foco, telas estreitas e reprodução dos totais do Dashboard, Extrato e CSV em réplica local.

**Decisão para avançar:** reconciliar o mesmo mês no Dashboard, no Extrato e no CSV com uma série ajustada, uma parcela excluída e uma receita pendente. Qualquer divergência de centavos bloqueia a ampliação do piloto.

## Etapa 3 — Reduzir o trabalho manual

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-08 | P1 · M | **Modelos de lançamento.** Salvar descrição, natureza, tipo, categoria e modalidade como modelo. Ao reutilizar, pedir competência e confirmação do valor. Avisar se uma classificação foi desativada. O modelo sozinho nunca entra no saldo. |
| FLX-09 | P1 · G | **Importação guiada de CSV.** Após FLX-05 e FLX-06, mapear colunas, revisar totais, identificar possíveis duplicatas e associar itens a ocorrências existentes. Reenviar o mesmo lote deve ser seguro. Desfazer o lote preserva registros manuais e pede revisão de itens editados depois da importação. |
| FLX-10 | P2 · M | **Regras pessoais de classificação.** Após FLX-09, sugerir tipo e categoria por descrição e natureza. Mostrar a regra aplicada e pedir confirmação. Resolver conflitos por ordem explícita, ignorar classificações desativadas e preservar o histórico. |
| FLX-11 | P2 · G | **Importar OFX.** Reutilizar a revisão e a prevenção de duplicatas de FLX-09. Validar arquivos fictícios de diferentes origens, datas, sinais, centavos e identificadores. Informar o formato incompatível antes de gravar. |

### Aceite técnico do FLX-11

**Objetivo:** permitir que cada pessoa importe seu extrato bancário OFX em Extrato → Importar OFX, com selo Beta e comentários para todas as contas autenticadas.

- Ler localmente um extrato bancário de uma conta em BRL por arquivo, até 512 KiB e 300 transações. Aceitar OFX 1.x (SGML) e 2.x (XML), UTF-8 e Windows-1252. Usar a data contábil do banco sem deslocar o mês, o sinal do valor e centavos inteiros. Mostrar o período e a quantidade antes do envio.
- Rejeitar o lote inteiro antes da gravação se faltar identificação de banco, conta ou transação, houver identificadores repetidos no arquivo, data ou valor inválido, moeda diferente, correção, arquivo incompleto ou formato incompatível. Indicar a linha ou transação com problema e permitir trocar o arquivo.
- Manter o arquivo e os identificadores originais no navegador. Enviar apenas os campos da revisão e uma impressão SHA-256 por usuário, banco, conta e FITID. Restringir as consultas à sessão autenticada. Impedir reuso do mesmo identificador na mesma conta, inclusive entre lotes sobrepostos e gravações simultâneas. Permitir o mesmo FITID em outra conta.
- Reutilizar conferência, sugestões opcionais, privacidade, confirmação, histórico e reversão do CSV. Proteger lançamentos existentes e ignorar por padrão possíveis duplicatas. Conferir arquivos fictícios, reversão, reenvio, isolamento, teclado, celular e desktop.

### Aceite técnico do FLX-10

**Objetivo:** reduzir a classificação repetitiva com sugestões pessoais em Novo lançamento e na prévia do CSV. Disponível para todas as contas autenticadas com selo Beta e comentários nas configurações.

- Em Configurações → Regras de classificação, criar, editar, pausar, reativar e excluir com confirmação. A descrição deve conter o trecho literal de 2 a 80 caracteres. Ignorar maiúsculas, espaços repetidos e acentos. Exigir natureza e pelo menos um tipo ou categoria compatível e ativo.
- Prioridade explícita de 1 a 9999 por conta, menor número primeiro. Bloquear empates e explicar como corrigir. Quando o tipo ou a categoria estiver desativado ou incompatível, ignorar a regra inteira e tentar a próxima. Indicar o motivo nas configurações.
- Sugerir sem gravar: mostrar condição, prioridade, tipo e categoria. Ao aceitar, preencher apenas campos vazios. Respeitar decisões manuais, permitir dispensar e rever. Ajustar o texto ou natureza invalida a sugestão aceita. Não reclassificar histórico, edição, simulação ou vínculo existente.
- No CSV, pedir aceite por nova linha; ignorar e vincular não aplicam regras. Revalidar a revisão na conta autenticada antes de confirmar. Mudanças na regra ou classificação invalidam prévias desatualizadas. Manter a transação única e os controles de reenvio e reversão.
- Garantir isolamento por sessão, RLS e FKs compostas. Conferir duas contas, desativação, troca de categoria, conflitos, cancelamento, teclado, celular e desktop. Falha de leitura não deve autorizar uma classificação silenciosa.

### Aceite técnico do FLX-09

**Objetivo:** em Extrato → Importar CSV, permitir a qualquer conta revisar e conciliar um arquivo antes de registrar lançamentos. Selo Beta e comentários no próprio fluxo.

- Ler somente no navegador arquivos CSV UTF-8 de até 512 KiB, 300 movimentações e 32 colunas. Aceitar vírgula, ponto e vírgula ou tabulação e campos entre aspas. Mapear descrição, data ou competência, valor e natureza opcional. Tratar datas brasileiras e ISO, centavos, sinais e moeda BRL. Recusar moeda incompatível, datas inexistentes e linhas inválidas identificando o registro. Cancelar ou remapear antes de confirmar não grava nada.
- Mostrar totais de receitas, despesas e saldo, valores que serão adicionados e quantidades por decisão. Respeitar a ocultação de valores. Criar somente lançamentos únicos em cada competência, sem recriar séries, confirmar pagamentos automaticamente ou aplicar regras de classificação. Indicar que os demais campos serão ignorados.
- Sugerir vínculos por competência, natureza e valor exato, incluindo parcelas e recorrências ajustadas. Sinalizar repetições no arquivo e no Extrato. Começar com suspeitas ignoradas e exigir escolha explícita para gravá-las. Vincular sem alterar a ocorrência. Bloquear associações repetidas e prévias desatualizadas.
- Revalidar entradas e conta no servidor. Aplicar lote em uma transação com chave única por usuário e conteúdo normalizado, inclusive no reenvio em outra ordem. Preservar RLS e chaves compostas. O arquivo original fica no dispositivo.
- Listar lotes, revisar antes de desfazer e preservar os lançamentos manuais, vinculados, editados ou conferidos. Revalidar a revisão antes de remover. Testar reenvio, falha no meio do lote, concorrência, duas contas, teclado, celular e desktop.

**Verificação local:** no conjunto fictício com aluguel, receita e feira, o fluxo manual precisou de dois lançamentos além do aluguel já registrado. A importação criou dois lançamentos, vinculou o aluguel e ignorou a feira repetida. O saldo final coincidiu em R$ 730,05. Duas abas enviando o mesmo lote de teste produziram um único registro de lote. O teste de tempo com participantes continua pendente para a revisão da etapa 3.

### Aceite técnico do FLX-08

**Objetivo:** reaproveitar os campos de um lançamento na tela Novo lançamento. Disponível para todas as contas autenticadas com selo Beta e comentários.

- Salvar separadamente descrição, natureza, tipo, categoria e modalidade, inclusive antes de informar valor e competência. Excluir o modelo com confirmação, preservando os lançamentos anteriores. Salvar, escolher, cancelar e excluir modelos não movimenta saldo.
- Ao usar, abrir um rascunho editável com valor e competência vazios. No parcelamento, pedir também a quantidade e recalcular a prévia. Confirmar valor, mês e modalidade antes de incluir pelo fluxo normal. Evitar envios repetidos.
- Avisar sobre classificação inativa ou incompatível e retirar a seleção indisponível. Permitir substituição ou uso sem classificação. Revalidar os vínculos no banco na gravação e rejeitar sessões trocadas e modelos inexistentes.
- Manter cada modelo restrito à conta autenticada, com RLS e chaves compostas. Conferir duas contas, digitação por teclado, celular e computador, cancelamento, erros e formulário comum e simulações.

**Decisão para avançar:** comparar o tempo e as correções ao registrar o mesmo conjunto fictício manualmente e por arquivo. Validar repetição do envio, cancelamento, reversão e isolamento entre contas. Qualquer duplicação ou gravação parcial inesperada bloqueia a expansão.

## Etapa 4 — Metas de reserva

| ID | Prioridade | Recurso |
| --- | --- | --- |
| FLX-13 | P2 · M | **Metas de reserva.** Definir um valor-alvo e acompanhar o que foi guardado e retirado em cada mês. |

### Aceite técnico do FLX-13

**Objetivo:** em Dashboard → Metas de reserva, acompanhar um ou mais objetivos pessoais em reais. Acesso pelo fluxo normal, selo Beta e comentários para todas as contas autenticadas.

- Criar uma meta com nome próprio e valor positivo em centavos. Permitir editar nome e objetivo sem apagar o histórico. Não aceitar nomes vazios ou duplicados na conta. Excluir somente uma meta sem movimentações e pedir confirmação.
- Registrar manualmente o que a pessoa já separou ou retirou, inclusive reservas anteriores, na competência selecionada até o mês atual de São Paulo. Mostrar a origem manual e explicar que não há transferência bancária. Não gerar receita, despesa, confirmação ou ajuste no Extrato, saldo, projeção ou fechamento.
- Mostrar a reserva acumulada até o mês, o que falta, o percentual, os aportes e retiradas do mês e o histórico. Se a reserva superar o objetivo, exibir o valor real e limitar a barra a 100%. Se ficar abaixo dele, voltar a mostrar a diferença. Ocultar valores e progresso conforme a preferência do Dashboard.
- Sem metas, orientar a criação da primeira. Sem registros no período, exibir o acumulado anterior. Impedir mês futuro, repetição do mesmo envio e saldo negativo em qualquer fechamento, inclusive nas correções retroativas. Permitir remover um registro após confirmação, preservando o restante.
- Validar com Zod, sessão no servidor, RLS e referência composta por dono. Testar centavos, virada de ano, limite atingido, cancelamento, erro, histórico, isolamento entre duas contas, teclado e telas pequenas e grandes.

## Backlog separado — Serviços para pesquisa

FLX-12, FLX-14 e FLX-15 ficam reservados para avaliação futura. Cada proposta precisa de decisão de escopo e especificação antes de iniciar um piloto. A conexão bancária depende da definição das contas manuais.

| ID | Prioridade | Serviço proposto e condição para iniciar um piloto |
| --- | --- | --- |
| FLX-12 | P2 | **Resumo mensal por e-mail.** Validar a demanda após FLX-07. Exigir adesão opcional, cancelamento fácil e um envio por competência. Manter valores e descrições no app e exigir autenticação ao abrir o resumo. |
| FLX-14 | P2 | **Contas e cartões manuais.** Especificar saldo inicial, transferências, fechamento e pagamento de fatura. Demonstrar com uma compra parcelada que o pagamento da fatura não duplica a despesa. Manter o cadastro mensal simples para quem não usar contas. |
| FLX-15 | P2 | **Conexão bancária via Open Finance.** Após FLX-09 e FLX-14, avaliar parceiro, custo por conta ativa, segurança e obrigações de tratamento dos dados. Antes do piloto, demonstrar consentimento, revogação, falha de sincronização e conciliação sem duplicar o que a pessoa já registrou. |

O controle de limites financeiros continua fora do plano. O lançamento manual permanece por mês e ano. Uma proposta que exija vencimento diário, um novo serviço externo ou novas permissões de acesso precisa de revisão específica.

## Rotina de entrega e acompanhamento

- Antes de desenvolver, registrar o objetivo, os estados vazios, os erros e os critérios de aceite do item. Reaproveitar as regras de competência, projeção e centavos de `lib/personal`. Mudanças de dados seguem Prisma, migrações versionadas e RLS. Validar os formulários com o mesmo esquema Zod no cliente e no servidor.
- Para cada Beta, registrar o número de participantes, os que concluíram a tarefa, os problemas encontrados e a ação seguinte. Coletar somente o necessário, sem incluir valores, descrições, fotos, extratos ou credenciais nas métricas. Comparar com a execução manual quando existir uma tarefa equivalente.
- Testar teclado, foco, leitores de tela, celular e desktop. Verificar acesso direto com duas contas, falhas no meio da operação e repetição dos envios. Bloquear a liberação se houver vazamento de dados ou alteração financeira indevida.
- Atualizar a ficha abaixo a cada revisão. A mudança de estado do item, a publicação e a retirada do selo exigem aprovação conforme as [regras do projeto](../AGENTS.md).

| Item | Estado | Responsável | Público | Próxima revisão | Evidências e decisão |
| --- | --- | --- | --- | --- | --- |
| FLX-00 | Em desenvolvimento | Equipe do Fluxo | Teste local | Antes do primeiro piloto | Teste de renderização em `tests/feature-badge.test.mjs` e prévia local em telas de 320 e 1366 px, nos dois temas. Aguardando revisão. |
| FLX-01 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após a publicação | Comentários em Configurações e nas funções, com histórico privado por conta. Testar com duas contas, acesso anônimo e suspensão em réplica local. |
| FLX-02 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Acesso pelo Dashboard, períodos e isolamento validados localmente. |
| FLX-03 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit 8fd71c4. Migração e testes de saldos, isolamento e privacidade conferidos. |
| FLX-04 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit 329d985. Simulação, cancelamento e gravação única validados em réplica local. |
| FLX-05 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit 844bbf1. Exportação mensal e anual verificadas em réplica local. |
| FLX-06 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit dbcdc04. Conferência por competência validada em réplica local. |
| FLX-07 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit ea2158b. Reabertura e links do Extrato verificados na réplica local. |
| FLX-08 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Publicado no commit 324ec73. Modelos e classificações inativas validados em réplica local. |
| FLX-09 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Extrato → Importar CSV. Reenvio em duas abas, vínculos e reversão validados na réplica local. Teste autenticado em produção pendente. |
| FLX-10 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Commit 54eda2b. Prioridade, aceite por linha e isolamento testados na réplica. Teste autenticado em produção pendente. |
| FLX-11 | Beta publicado | Equipe do Fluxo | Todas as contas autenticadas | Após os primeiros comentários | Commit b8961de. Migração aplicada e publicação verificada. Teste autenticado em produção pendente. |
| FLX-13 | Em revisão local | Equipe do Fluxo | Todas as contas autenticadas | Antes da publicação | Na réplica, conferidos os saldos, o histórico retroativo, a ocultação de valores, o isolamento e as telas de 320 e 1366 px. Migração e publicação pendentes. |

Na próxima revisão, incluir uma linha para cada item que sair do backlog. A ordem é uma proposta de prioridade, sem compromisso de calendário.
