# Teste do login no Fluxo

O Fluxo aceita duas formas de entrada pelo Supabase Auth: **conta Google** e **e-mail e senha**. Este roteiro confere a configuração e valida o fluxo completo em produção. Repita-o depois de qualquer mudança em autenticação, domínios ou credenciais do provedor.

## Situação em 20/12/2026

| Item | Situação |
| --- | --- |
| Entrar com Google em produção e abrir o Dashboard | Validado pelo usuário |
| Sessão mantida ao atualizar e ao reabrir o navegador | Validado pelo usuário |
| Sair em **Configurações → Sair** e voltar ao login | Validado pelo usuário |
| Rotas privadas sem sessão levam a `/login` | Validado: `/dashboard` sem sessão redireciona para o login |
| Retorno com erro (`/auth/callback?error=access_denied`) | Validado: 307 para `/login?erro=callback`, com mensagem no formulário |
| Isolamento entre contas no banco | Validado com identidades de teste em transações revertidas e pela linha de base de segurança |
| Cancelar o consentimento na tela real do Google | Pendente |
| Duas contas Google reais em perfis distintos do navegador | Pendente |

## Configuração esperada

| Quem redireciona | Destino exato | Onde cadastrar |
| --- | --- | --- |
| Google → Supabase | `https://wkusbnenexoomfbxjuov.supabase.co/auth/v1/callback` | Google Auth Platform → Clients → cliente **Web application** → **Authorized redirect URIs** |
| Supabase → Fluxo | `https://fluxo-eight-beryl.vercel.app/auth/callback` | Supabase → Authentication → URL Configuration → **Redirect URLs** |

- **Supabase → Authentication → URL Configuration:** **Site URL** é `https://fluxo-eight-beryl.vercel.app`. Para o desenvolvimento, autorize também `http://localhost:3000/auth/callback`, ou a porta que estiver em uso. Sem essa autorização, o Supabase devolve o login para a Site URL de produção.
- **Supabase → Sign In / Providers → Google:** o Client ID e o Client Secret precisam ser do mesmo cliente web do Google, e o segredo precisa estar ativo. O segredo fica só no painel do provedor.
- **Supabase → Sign In / Providers → Email:** habilitado. O cadastro por e-mail envia um link de confirmação que também volta por `/auth/callback`.
- **Google Auth Platform → Audience:** se o app estiver em modo de testes, a conta usada precisa estar na lista de usuários de teste. O consentimento pede apenas identificação básica, e-mail e perfil.
- **Vercel → Settings → Environment Variables (Production):** `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Depois de alterá-las, faça um novo deploy.

## Como o fluxo funciona

1. Em `/login`, **Continuar com Google** chama `signInWithOAuth` com `redirectTo` igual a `<origem>/auth/callback`. O Supabase usa PKCE e guarda o verificador em cookie.
2. O Google devolve ao Supabase, e o Supabase devolve ao Fluxo em `/auth/callback?code=…`.
3. `app/auth/callback/route.ts` troca o código pela sessão e redireciona com 307 para `/dashboard`. Se o código faltar ou a troca falhar, redireciona para `/login?erro=callback`. A resposta usa `Cache-Control: private, no-store`.
4. No primeiro acesso a uma página privada, o layout chama `ensure_personal_workspace`, que cria o perfil e o espaço de forma idempotente. Uma conta que entrou antes de as tabelas existirem recebe o espaço no próximo acesso.
5. O `proxy` renova a sessão em `/dashboard`, `/extrato`, `/lancamentos/*` e `/configuracoes/*`. A página inicial `/` é pública e não consulta o Supabase.

## Roteiro de validação em produção

- [ ] Numa janela privada, abrir `https://fluxo-eight-beryl.vercel.app/`. A página inicial abre sem sessão.
- [ ] Abrir `/dashboard` direto e confirmar o redirecionamento para `/login`.
- [ ] Clicar em **Continuar com Google**, entrar e confirmar a chegada ao Dashboard do mês atual.
- [ ] Em **Configurações → Perfil**, conferir o nome, o e-mail e a foto da conta Google. Em **Supabase → Authentication → Users**, conferir a identidade Google associada.
- [ ] Atualizar a página, fechar e reabrir o navegador. A sessão continua ativa.
- [ ] Usar **Configurações → Sair** e confirmar a volta ao login. Abrir `/dashboard` de novo exige login.
- [ ] Repetir com uma segunda conta Google num outro perfil do navegador. Criar lançamentos e aparências diferentes em cada conta e confirmar que nenhuma vê os dados da outra. Sair de uma conta não encerra a outra.
- [ ] Na tela do Google, cancelar o consentimento. O Fluxo volta ao formulário, mostra uma mensagem e permite tentar de novo.
- [ ] Criar uma conta por e-mail e senha, confirmar pelo link recebido e entrar.

Se uma etapa falhar, registre o horário, o domínio, o caminho, o status HTTP e a mensagem exibida. Compare **Vercel → Logs** com **Supabase → Authentication → Logs** e oculte cookies, códigos OAuth, tokens e senhas no registro.

## Problemas já resolvidos

| Sintoma | Causa | Correção |
| --- | --- | --- |
| O botão Google chamava `/undefined/auth/v1/settings` | Variáveis públicas do Supabase ausentes no build da Vercel | Variáveis cadastradas em Production e novo deploy |
| `Error 400: redirect_uri_mismatch` no Google | O callback do Supabase não estava no cliente OAuth usado | URL `…/auth/v1/callback` cadastrada no cliente com o mesmo Client ID |
| `Unable to exchange external code`, com `invalid_client` nos logs de Auth | Client Secret inválido no provedor Google do Supabase | Segredo ativo do mesmo cliente salvo no Supabase |
| O login local voltava para a produção | A porta local não estava entre as Redirect URLs | Autorizar o callback da porta usada no desenvolvimento |

## Banco de dados

A aplicação acessa os dados pelo cliente Supabase com a sessão do usuário, e as políticas RLS filtram pelo `auth.uid()`. O Prisma controla o esquema e as migrações (`prisma/`), mas não participa das consultas do espaço pessoal.

- `DATABASE_URL` aponta para o **Transaction pooler** (porta 6543) e está cadastrada como variável sensível na Vercel. O build inclui o certificado público `prisma/certs/supabase-ca.crt`.
- As duas primeiras migrações, hoje em `prisma/migrations/`, foram aplicadas em produção por `DATABASE_URL`, porque a conexão por `DIRECT_URL` (porta 5432) não responde a partir da rede de desenvolvimento. As próximas são aplicadas pelo workflow **Migrações do banco**, que roda no GitHub com o segredo `DIRECT_URL`.
- O formulário de login valida e-mail e senha com Zod antes de chamar o Supabase Auth e mostra o erro junto de cada campo.
- `supabase/tests/personal_security_baseline.sql` só faz leituras e pode rodar em produção. Os demais testes de `supabase/tests/` usam identidades fictícias e rodam numa réplica local com `npm run db:test`.
