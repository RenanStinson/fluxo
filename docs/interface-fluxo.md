# Fluxo · Interface responsiva

## Objetivo e jornada

A pessoa que acompanha as próprias finanças precisa ler o saldo do mês, entender o que o compõe, conferir o extrato e corrigir ou incluir um lançamento. A interface usa português do Brasil e valores reais da sessão. A página pública e o login apresentam o mesmo produto.

## Regras e aceite

- Começar pelas telas de celular. Mostrar mês, saldo, receitas e despesas juntos, com o controle de privacidade no saldo e o menu inferior ao alcance do polegar. Em telas maiores, posicionar o fluxo de caixa ao lado do saldo. Preservar os temas, a cor de destaque, a imagem e a transparência configuráveis.
- Preservar identidade, permissões, filtros, URLs, navegação mensal, previsões, cálculos em centavos, preferências, selos Beta e acesso a comentários. Ocultar valores também nas comparações e nos gráficos. Nenhuma operação financeira ocorre ao navegar.
- Aplicar as heurísticas de Nielsen: destino e competência visíveis, termos familiares, retorno e cancelamento, padrões comuns de campos e ações, confirmação destrutiva, escolhas reconhecíveis, atalhos, hierarquia enxuta, erros no campo e ajuda no contexto.
- Conferir todas as rotas em celular e desktop, leitura em 320 px, foco visível, movimento reduzido e alvos de toque. Verificar meses com saldo positivo, negativo, sem registros e com valores ocultos. Manter estados de carregamento, falha e recuperação. Revisar o build e os testes antes da publicação.

## Revisão da jornada do saldo ao extrato

- Em 320 px, abrir Receitas ou Despesas deve mostrar a seleção aplicada e os resultados com os filtros avançados recolhidos. Buscar pela descrição com toque ou Enter deve conservar a competência e os demais filtros. Permitir remover cada critério ou limpar o conjunto, inclusive quando o resultado estiver vazio.
- Ao tocar ou pressionar Enter em um dos últimos lançamentos, abrir os detalhes da ocorrência do mês consultado no extrato. Se o item ficar indisponível, manter o aviso de recuperação. O botão Voltar do navegador deve permitir retornar ao painel.
- Ao ocultar valores no painel, mascarar também as linhas e os detalhes de parcelas no extrato. Disponibilizar o mesmo controle nas duas telas. A edição explícita continua mostrando o valor no campo para correção.
- Em telas estreitas, conservar a leitura da descrição e do valor de lançamentos longos. Verificar contraste dos filtros em ambos os temas, operação por teclado, mensagens de erro e estado vazio.

## Do convite público ao cadastro

- **Criar minha conta** abre o cadastro diretamente. **Entrar** continua abrindo o login. O modo escolhido deve sobreviver à atualização da página.
- Alternar entre as duas opções mantém o e-mail, limpa senha e avisos e devolve o foco ao e-mail. A troca de modo não envia o formulário. A primeira visita mantém o teclado fechado até a interação da pessoa.
- Um modo desconhecido ou o retorno de um link expirado abre a entrada. Verificar mensagem de recuperação e foco no primeiro campo inválido em celular e desktop.
