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
| FLX-01 | P0 · M | **Acesso e comentários.** Liberar cada piloto para contas de teste escolhidas. Permitir enviar um comentário vinculado ao ID do recurso, com prévia e cancelamento. Testar o bloqueio por URL e ação direta com uma segunda conta sem acesso. A desativação do piloto deve preservar os registros. |

### Regra obrigatória para todas as entregas futuras

1. **Backlog → Em desenvolvimento → Beta → Estável.** Um recurso também pode ser **Suspenso**. O planejamento sozinho não exibe selo. Toda novidade deste backlog começa em **Beta** na primeira liberação aos usuários, inclusive integrações e serviços opcionais.
2. Mostrar o texto **Beta** junto ao nome no menu, atalho, cartão ou botão que abre a novidade e no título da tela, painel ou diálogo de destino. Quando a novidade for uma ação dentro de uma tela estável, marcar somente essa ação e sua interface. Exemplo: **Simular compra** `Beta` dentro do Dashboard.
3. Explicar no primeiro uso que o recurso está em teste, quais são as limitações conhecidas e como enviar comentários. No celular e no computador, o selo fica legível nos temas claro e escuro, com texto acessível ao leitor de tela. O estado deve ser compreensível sem depender de cor ou de passar o mouse.
4. Controlar acesso no servidor por recurso e por conta quando houver piloto restrito. Uma funcionalidade suspensa deixa de aceitar operações novas. Preservar leitura e recuperação dos dados já salvos por um caminho seguro. Testar a suspensão antes da abertura do piloto.
5. Na revisão, registrar o ID, o estado, os locais em que o selo aparece, o público, o responsável e a data de reavaliação. Proposta para sair do Beta: duas semanas de uso, cinco participantes que concluíram a tarefa, testes de aceite e regressão aprovados, zero falhas abertas de isolamento, perda, duplicação ou cálculo incorreto e aprovação explícita do responsável pelo produto. Ao promover, remover o selo em todos os pontos pelo mesmo estado central. O tempo decorrido sozinho não promove o recurso.

### Aceite técnico do FLX-00

O objetivo é identificar cada funcionalidade em teste de maneira consistente. O ID do backlog é a chave do estado de lançamento. Cada acesso e seu destino usam o mesmo ID. Um item em **Backlog**, **Em desenvolvimento**, **Suspenso** ou **Estável** fica sem selo. Um recurso desconhecido deve ser rejeitado na tipagem. A ausência de um ID em um acesso existente mantém sua apresentação atual.

Verificar com um recurso de teste no menu, em um atalho, cartão, botão e título. Ao mudar somente o estado de Beta para Estável, todos os selos devem desaparecer. Trocar o tema e reduzir a largura da tela devem manter a leitura do texto e o foco do controle que contém o selo. O selo é informativo. A liberação por conta e o recebimento de comentários pertencem ao FLX-01.

**Como integrar:** cadastre o ID em `lib/feature-releases.ts`. Mantenha o estado em `backlog` ou `development` até o piloto. Na primeira liberação, mude-o para `beta`. Para um destino do menu pessoal, informe `feature` em `destinations` para marcar tanto o menu superior quanto o inferior e o título comum. Em atalhos, ações e títulos próprios, coloque `<FeatureBadge feature="FLX-04" />` ao lado do nome, substituindo o ID pelo do recurso. Se o controle tiver `aria-label` próprio, inclua a condição Beta no nome acessível usando `featureStage`. Para promover o item após aprovação, altere o estado para `stable`. Para suspender, use `suspended` e aplique o bloqueio previsto no FLX-01.

### Aceite técnico do FLX-01

**Objetivo:** abrir o primeiro piloto de comentários apenas para participantes convidados. A lista inicia vazia. Um operador autorizado concede ou suspende um convite por conta e recurso no banco. O servidor obtém a identidade da sessão, verifica o estágio e consulta o convite ao abrir a página e ao enviar. O selo identifica o acesso em Configurações e o título do piloto.

**Aceite:** a pessoa convidada lê as limitações, digita de 1 a 500 caracteres, confere o texto, cancela sem enviar ou confirma uma vez e encontra o comentário no próprio histórico. Outro usuário não pode entrar pela URL, forjar o envio ou ler esse comentário. Um piloto suspenso bloqueia envios até em telas já abertas e preserva a consulta privada aos comentários anteriores.

**Falhas:** negar acesso por padrão a IDs desconhecidos ou sem convite. Texto vazio, só com espaços ou longo demais recebe orientação junto ao campo. Se a gravação falhar, preservar o rascunho para correção. Comentários são texto livre e não incluem anexos nem dados financeiros automáticos.

#### Operação do piloto

O piloto inicial é o próprio envio de comentários (`FLX-01`). A seção **Recursos em teste** em **Configurações** oferece o acesso com selo Beta. A página `/configuracoes/beta/FLX-01` valida o convite no servidor. O histórico em Configurações mostra os últimos 20 comentários da conta, inclusive após a suspensão. A equipe autorizada consulta os comentários no banco pelo ID do recurso. Não há caixa de respostas ou anexos neste piloto.

Após a aprovação, aplique primeiro a migração `20261228150000_beta_access_feedback` pelo fluxo **Migrações do banco**. A lista de participantes começa vazia. Um operador autorizado deve conferir o UUID da conta de teste em **Supabase → Authentication → Users**. No editor SQL administrativo, substitua o marcador pelo UUID escolhido e execute somente a operação desejada.

Conceder ou reativar um convite:

```sql
insert into public.personal_beta_access (user_id, feature_id, active)
values ('<UUID da conta convidada>', 'FLX-01', true)
on conflict (user_id, feature_id) do update set active = true;
```

Suspender o envio de uma conta, mantendo os registros:

```sql
update public.personal_beta_access set active = false
where user_id = '<UUID da conta convidada>' and feature_id = 'FLX-01';
```

Para suspender o piloto inteiro, desative primeiro todos os convites daquele recurso no banco (`update public.personal_beta_access set active = false where feature_id = 'FLX-01';`). Isso interrompe também as inserções diretas na API de dados. Em seguida, altere o estágio central para `suspended`. Mantenha as linhas de convite para conservar o histórico. Uma retomada exige o estágio `beta` e a reativação individual dos participantes escolhidos.

Na inclusão dos próximos pilotos, registre o ID e o título em `lib/beta/model.ts`, use o mesmo ID nos acessos e no destino e verifique `authorizedPilot` em cada entrada de servidor. Proteja as gravações do domínio correspondente no banco. As políticas desta entrega cobrem convites e comentários.

## Etapa 1 — Antecipar os próximos meses

**Objetivo:** responder se uma nova despesa cabe no planejamento. Começar após FLX-00 e FLX-01.

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-02 | P0 · M | **Compromissos futuros.** Listar por mês as despesas recorrentes e parceladas dos próximos 3, 6 ou 12 meses. Abrir a ocorrência correta no Extrato. Mostrar a posição e o mês da última parcela, respeitando exclusões, encerramentos e alterações pontuais. |
| FLX-03 | P0 · M | **Projeção mensal.** Usar o cálculo de FLX-02 com receitas e despesas para destacar o primeiro mês com resultado negativo. Exibir as movimentações que explicam o resultado. Com zero receitas cadastradas, mostrar o valor previsto e a ausência de receitas. Respeitar **Ocultar valores**. |
| FLX-04 | P0 · M | **Simular compra.** Sobre FLX-03, comparar o cenário atual com uma despesa única ou parcelada. Mostrar as diferenças no saldo de cada mês. Cancelar descarta o cenário. Confirmar abre **Novo lançamento** preenchido para revisão. Só o envio final grava a compra, uma única vez. |

**Caso de referência:** uma compra de R$ 1.200,03 em quatro parcelas iniciada em novembro reduz os resultados de novembro, dezembro e janeiro em R$ 300,00 cada e o de fevereiro em R$ 300,03. Março mantém o resultado anterior. Conferir também uma recorrência encerrada e uma parcela excluída.

**Decisão para avançar:** em um teste com cinco participantes, pelo menos quatro devem identificar o mês mais apertado e simular a compra sem ajuda. Conferir que nenhuma simulação cancelada alterou o Extrato.

## Etapa 2 — Conferir e guardar os dados

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-05 | P1 · P | **Exportar o Extrato em CSV.** Respeitar os filtros atuais, a competência de cada ocorrência, a moeda e a numeração das parcelas. Conferir o total em centavos, neutralizar fórmulas em textos e avisar que o arquivo contém valores mesmo com a tela mascarada. Pode começar após a etapa 0. |
| FLX-06 | P1 · M | **Conferência do mês.** Permitir marcar e desmarcar uma ocorrência como paga ou recebida e filtrar pendências. Um registro antigo começa como “A conferir”. A marcação é individual por série e competência. Mostrar separadamente os valores confirmados e o saldo mensal já existente. |
| FLX-07 | P1 · M | **Resumo de fechamento.** Após FLX-06, reunir pendências, maiores variações de categorias e compromissos seguintes. Cada diferença deve levar ao Extrato correspondente. Reabrir o resumo após uma correção atualiza os totais e mantém o histórico editável. |

**Decisão para avançar:** reconciliar o mesmo mês no Dashboard, no Extrato e no CSV com uma série ajustada, uma parcela excluída e uma receita pendente. Qualquer divergência de centavos bloqueia a ampliação do piloto.

## Etapa 3 — Reduzir o trabalho manual

| ID | Prioridade e porte | Entrega e critério de aceite |
| --- | --- | --- |
| FLX-08 | P1 · M | **Modelos de lançamento.** Salvar descrição, natureza, tipo, categoria e modalidade como modelo. Ao reutilizar, pedir competência e confirmação do valor. Avisar se uma classificação foi desativada. O modelo sozinho nunca entra no saldo. |
| FLX-09 | P1 · G | **Importação guiada de CSV.** Após FLX-05 e FLX-06, mapear colunas, revisar totais, identificar possíveis duplicatas e associar itens a ocorrências existentes. Reenviar o mesmo lote deve ser seguro. Desfazer o lote preserva registros manuais e pede revisão de itens editados depois da importação. |
| FLX-10 | P2 · M | **Regras pessoais de classificação.** Após FLX-09, sugerir tipo e categoria por descrição e natureza. Mostrar a regra aplicada e pedir confirmação. Resolver conflitos por ordem explícita, ignorar classificações desativadas e preservar o histórico. |
| FLX-11 | P2 · G | **Importar OFX.** Reutilizar a revisão e a prevenção de duplicatas de FLX-09. Validar arquivos fictícios de diferentes origens, datas, sinais, centavos e identificadores. Informar o formato incompatível antes de gravar. |

**Decisão para avançar:** comparar o tempo e as correções ao registrar o mesmo conjunto fictício manualmente e por arquivo. Validar repetição do envio, cancelamento, reversão e isolamento entre contas. Qualquer duplicação ou gravação parcial inesperada bloqueia a expansão.

## Etapa 4 — Investigar novos serviços

Os itens abaixo estão em **Backlog para pesquisa**. A especificação atual exclui esses domínios ou canais. Cada um precisa de uma decisão de escopo e de uma especificação aprovada antes de ser implementado. Protótipos usam dados fictícios. Se liberados aos usuários, seguem a mesma regra de **Beta**.

| ID | Prioridade | Serviço proposto e condição para iniciar um piloto |
| --- | --- | --- |
| FLX-12 | P2 | **Resumo mensal por e-mail.** Validar a demanda após FLX-07. Exigir adesão opcional, cancelamento fácil e um envio por competência. Manter valores e descrições no app e exigir autenticação ao abrir o resumo. |
| FLX-13 | P2 | **Metas de reserva.** Testar se o usuário consegue definir um objetivo e acompanhar o progresso mensal. Especificar a origem dos aportes e demonstrar que a reserva não é contada duas vezes como despesa. |
| FLX-14 | P2 | **Contas e cartões manuais.** Especificar saldo inicial, transferências, fechamento e pagamento de fatura. Demonstrar com uma compra parcelada que o pagamento da fatura não duplica a despesa. Manter o cadastro mensal simples para quem não usar contas. |
| FLX-15 | P2 | **Conexão bancária via Open Finance.** Após FLX-09 e FLX-14, avaliar parceiro, custo por conta ativa, segurança e obrigações de tratamento dos dados. Antes do piloto, demonstrar consentimento, revogação, falha de sincronização e conciliação sem duplicar o que a pessoa já registrou. |

O controle de limites financeiros continua fora do plano. O lançamento manual permanece por mês e ano. Uma proposta que exija vencimento diário, um novo serviço externo ou novas permissões de acesso precisa de revisão específica.

## Rotina de entrega e acompanhamento

- Antes de desenvolver, registrar o objetivo, os estados vazios, os erros e os critérios de aceite do item. Reaproveitar as regras de competência, projeção e centavos de `lib/personal`. Mudanças de dados seguem Prisma, migrações versionadas e RLS. Validar os formulários com o mesmo esquema Zod no cliente e no servidor.
- Para cada Beta, registrar o número de convidados, os que concluíram a tarefa, os problemas encontrados e a ação seguinte. Coletar somente o necessário, sem incluir valores, descrições, fotos, extratos ou credenciais nas métricas. Comparar com a execução manual quando existir uma tarefa equivalente.
- Testar teclado, foco, leitores de tela, celular e desktop. Verificar acesso direto com duas contas, falhas no meio da operação e repetição dos envios. Bloquear a liberação se houver vazamento de dados ou alteração financeira indevida.
- Atualizar a ficha abaixo a cada revisão. A mudança de estado do item, a publicação e a retirada do selo exigem aprovação conforme as [regras do projeto](../AGENTS.md).

| Item | Estado | Responsável | Público | Próxima revisão | Evidências e decisão |
| --- | --- | --- | --- | --- | --- |
| FLX-00 | Em desenvolvimento | Equipe do Fluxo | Teste local | Antes do primeiro piloto | Teste de renderização em `tests/feature-badge.test.mjs` e prévia local em telas de 320 e 1366 px, nos dois temas. Aguardando revisão. |
| FLX-01 | Em desenvolvimento | Equipe do Fluxo | Somente convidados | Antes de FLX-02 | Testes de acesso, validação, envio, isolamento e suspensão em réplica local. Aguardando revisão e escolha das contas. |

Na próxima revisão, incluir uma linha para cada item que sair do backlog. A ordem é uma proposta de prioridade, sem compromisso de calendário.
