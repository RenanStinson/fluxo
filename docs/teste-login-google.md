# Login com Google no Fluxo

O fluxo estará aprovado quando uma conta de teste conseguir entrar pela página de produção, abrir o próprio espaço, atualizar a página mantendo a sessão e sair. Um visitante sem sessão deve voltar ao login ao acessar a página inicial.

## Resultados de 20/12/2026

| Teste executado | Resultado observado |
| --- | --- |
| Abrir `/login` na Vercel e clicar em **Continuar com Google** em um navegador sem sessão | A página retornou HTTP 200. O botão tentou acessar `/undefined/auth/v1/settings` no domínio da aplicação, recebeu 404 e exibiu a mensagem de falha. O código entregue ao navegador não continha a URL nem a chave pública esperadas do Supabase. |
| Abrir `/` na Vercel como visitante | HTTP 500. O redirecionamento esperado para `/login` está pendente. |
| Consultar as configurações públicas de Auth com a chave do projeto | HTTP 200. Os provedores Google e e-mail estão habilitados. |
| Clicar no botão Google no build local com o mesmo projeto Supabase | A consulta de configurações retornou 200 e a autorização com PKCE redirecionou para o Google. A requisição enviou como retorno do Google a URL do Supabase indicada abaixo. |
| Iniciar a autorização do Supabase diretamente, usando o callback da aplicação em produção | O Google exibiu **Error 400 — redirect_uri_mismatch**. A autenticação parou antes de criar a sessão. |
| Acessar o callback da aplicação sem código e com `error=access_denied` | Nos dois casos a Vercel retornou 307 para `/login?erro=callback`. O cancelamento pelo usuário na tela real do Google ainda precisa ser testado. |
| Executar uma leitura pelo Prisma com a configuração local | `SELECT 1` passou. A conexão do ambiente Vercel e a execução de migrações têm validação separada. |

## Reteste após configurar a Vercel

No novo deploy de produção, o visitante chegou a `/login` ao abrir a raiz. No navegador, o botão Google recebeu 200 de `/auth/v1/settings` e 302 de `/auth/v1/authorize` no Supabase. O Google ainda respondeu com `redirect_uri_mismatch`. Consentimento, sessão e saída seguem pendentes. [Deploy verificado](https://vercel.com/renansantossud87-1594/fluxo/2YvHYhm4izY2a9s3W2KcSFfTpJCN)

A variável sensível `DATABASE_URL` foi cadastrada em Production. O deploy do commit `457292c` incluiu o certificado público `prisma/certs/supabase-ca.crt`. A consulta local `SELECT 1` com esse certificado passou. A consulta no runtime da Vercel segue pendente. [Deploy do certificado](https://vercel.com/renansantossud87-1594/fluxo/CKAiViGEp8MhvoYf6u8ru14He2Xj)

Nesse deploy, o login abriu a tela de entrada do Google sem `redirect_uri_mismatch`. Um reteste sem sessão confirmou o retorno da raiz para `/login` e a resposta 307 do callback simulado com `error=access_denied`. Na tentativa com uma conta real, o callback da aplicação recebeu `unexpected_failure` com a mensagem `Unable to exchange external code` e voltou para `/login?erro=callback`. A sessão ainda precisa ser validada.

O evento de Auth confirmou `invalid_client` com a mensagem `The provided client secret is invalid`. O provedor Google do projeto deve usar um segredo ativo do mesmo cliente web cujo Client ID está salvo no Supabase. Depois de salvar o segredo no painel do Supabase, inicie uma nova tentativa pelo Fluxo. [Configuração do provedor](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [Gerenciar clientes OAuth](https://support.google.com/cloud/answer/15549257)

## 1. Configurar as variáveis públicas na Vercel

- [x] Abrir o projeto **fluxo** na equipe **renansantossud87-1594**. Em **Settings → Environment Variables**, selecionar **Production** e conferir as duas variáveis abaixo. Para fazer isso pelo terminal, autenticar a Vercel CLI com uma conta que tenha acesso ao projeto e vincular a pasta ao projeto existente.
- [x] Definir `NEXT_PUBLIC_SUPABASE_URL` como `https://wkusbnenexoomfbxjuov.supabase.co`.
- [x] Definir `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a chave **publishable** do mesmo projeto, disponível no painel **Connect** do Supabase. As duas variáveis são usadas pelo navegador.
- [x] Após salvar, iniciar um novo deploy de **Production** com o commit aprovado. Abrir o domínio de produção e conferir na aba de rede do navegador que o clique em Google consulta `/auth/v1/settings` no domínio do **Supabase** e recebe 200. [Variáveis de ambiente na Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)

## 2. Corrigir o retorno no Google Cloud e conferir o Supabase

| Quem redireciona | Destino exato | Onde cadastrar |
| --- | --- | --- |
| Google → Supabase | `https://wkusbnenexoomfbxjuov.supabase.co/auth/v1/callback` | Google Auth Platform → Clients → cliente do tipo **Web application** → **Authorized redirect URIs** |
| Supabase → Fluxo | `https://fluxo-eight-beryl.vercel.app/auth/callback` | Supabase → Authentication → URL Configuration → **Redirect URLs** |

- [ ] No Supabase, abrir **Authentication → Sign In / Providers → Google**. Identificar o **Client ID** em uso. No Google Cloud, editar exatamente o cliente com esse ID e cadastrar a primeira URL da tabela, inclusive o caminho e sem barra extra no fim. Salvar e aguardar a propagação.
- [ ] No mesmo cliente Google, conferir a origem JavaScript da aplicação, `https://fluxo-eight-beryl.vercel.app`. No Supabase, conferir se o **Client Secret** corresponde a esse cliente. Manter o secret no painel do provedor. [Login com Google no Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Regras de retorno do Google](https://developers.google.com/identity/protocols/oauth2/web-server#authorization-errors-redirect-uri-mismatch)
- [ ] Em **Google Auth Platform → Audience**, conferir quem pode usar o aplicativo. Se estiver em modo de testes com público externo, adicionar a conta usada no teste à lista de usuários de teste.
- [ ] No Supabase, definir **Site URL** como `https://fluxo-eight-beryl.vercel.app` e autorizar a segunda URL da tabela. Para desenvolvimento, autorizar também `http://localhost:3000/auth/callback` se essa for a porta utilizada. Para previews, configurar as variáveis do ambiente **Preview** e autorizar os endereços de teste escolhidos. [URLs de redirecionamento no Supabase](https://supabase.com/docs/guides/auth/redirect-urls)

## 3. Validar o fluxo completo em produção

- [x] Em uma janela privada, abrir a raiz do Fluxo. Confirmar que o visitante chega ao login sem erro 500.
- [x] Clicar em **Continuar com Google** e confirmar que a tela de entrada do Google abre sem o erro 400.
- [x] Consultar o evento de Auth da tentativa e identificar a causa da falha na troca do código. O Google rejeitou o Client Secret com `invalid_client`. [Logs no Supabase](https://supabase.com/docs/guides/observability/logs)
- [ ] Entrar com uma conta Google, voltar ao Fluxo e abrir **Seu espaço pessoal**.
- [ ] Conferir o e-mail exibido no espaço e a identidade Google associada em **Supabase → Authentication → Users**.
- [ ] Atualizar a página e abrir a raiz em outra aba do mesmo navegador. A sessão deve continuar ativa. Usar **Sair da conta**, voltar à raiz e confirmar que ela exige novo login.
- [ ] Repetir o fluxo em outro perfil do navegador com uma segunda conta permitida. Confirmar que cada espaço exibe apenas o e-mail da própria sessão.
- [ ] Cancelar um login na tela do Google. Confirmar que o Fluxo volta ao formulário, mostra uma mensagem e permite nova tentativa.
- [ ] Se uma etapa falhar, registrar o horário, o domínio, o caminho, o status e a mensagem. Comparar **Vercel → Logs** com **Supabase → Authentication → Logs**. Ocultar cookies, códigos OAuth, tokens e senhas no registro do teste.

## 4. Validar o PostgreSQL para os módulos financeiros

O login acima usa o Supabase Auth por HTTPS. As próximas verificações cobrem as funcionalidades que consultarem o banco com Prisma.

- [x] Configurar a variável privada `DATABASE_URL` de produção com o **Transaction pooler** do projeto, porta **6543**, e a senha codificada para URL. Incluir no build o certificado público apontado por `sslrootcert`.
- [ ] Validar uma consulta de leitura pelo Prisma no ambiente Vercel e registrar o resultado sem exibir a URL de conexão.
- [ ] No ambiente responsável pelas migrações, configurar `DIRECT_URL` com **Session pooler** ou conexão direta, porta **5432**. Repetir o teste de leitura sem VPN quando combinado, antes da primeira migração. [Conectar Prisma ao Supabase](https://supabase.com/docs/guides/database/prisma)
