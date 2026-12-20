# Fluxo

Fluxo é um espaço de finanças pessoais organizado por mês. Cada pessoa entra com a conta Google ou com e-mail e senha e registra receitas e despesas únicas, recorrentes ou parceladas. O app mostra o saldo de cada mês, o extrato com edição e exclusão, categorias e tipos personalizáveis e uma aparência própria (tema, cor, transparência e imagem de fundo).

Produção: <https://fluxo-eight-beryl.vercel.app>

## Documentação

- [Especificação do espaço financeiro pessoal](docs/espaco-financeiro-pessoal.md): regras, critérios de aceite e decisões de cada funcionalidade.
- [Teste do login](docs/teste-login-google.md): configuração do Google e do Supabase Auth e roteiro de validação.
- [AGENTS.md](AGENTS.md): regras de arquitetura, interface e publicação do projeto.

## Tecnologias

- Next.js 16 (App Router, Cache Components, Server Actions e `proxy.ts`) com React 19 e TypeScript.
- Supabase: Auth para login e sessão, PostgreSQL com RLS para os dados e Storage para a imagem de fundo.
- Interface com shadcn/ui (Radix), Tailwind CSS 4, ícones lucide e animações com Motion.
- Validação com zod. Valores em centavos inteiros e competência no formato `AAAA-MM`, no fuso de São Paulo.
- Deploy na Vercel, integrado ao GitHub.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `app/` | Rotas. `/` é a página inicial pública, `/login` faz a entrada e `/auth/callback` conclui o login. |
| `app/(espaco)/` | Rotas privadas com layout comum: `dashboard`, `extrato`, `lancamentos/novo` e `configuracoes`, cada uma com o próprio `loading.tsx`. |
| `components/ui/` | Componentes do shadcn/ui. |
| `components/personal/`, `components/landing/` | Componentes do espaço pessoal e da página inicial. |
| `lib/personal/` | Regras do domínio: modelo e validação, períodos e parcelas, extrato, aparência, leitura de dados e Server Actions. |
| `lib/supabase/`, `lib/auth/` | Clientes Supabase do navegador e do servidor, sessão e perfil. |
| `proxy.ts` | Renova a sessão nas rotas privadas e impede cache compartilhado. |
| `supabase/migrations/`, `supabase/tests/` | Schema, RLS, funções e Storage; testes SQL de isolamento e segurança. |
| `tests/` | Testes das regras financeiras com o executor nativo do Node. |

## Como rodar localmente

Requisitos: Node.js 24 (os testes importam TypeScript direto) e acesso ao projeto Supabase.

1. Instale as dependências com `npm install`. O `postinstall` gera o Prisma Client.
2. Crie o `.env.local` com as variáveis abaixo. Os valores ficam no gerenciador de credenciais e nunca vão para o Git.
3. Rode `npm run dev` e abra <http://localhost:3000>.

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase. Pública. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do Supabase. Pública. |
| `DATABASE_URL` | PostgreSQL pelo **Transaction pooler** (porta 6543) com `pgbouncer=true`. Privada. |
| `DIRECT_URL` | Conexão de sessão (porta 5432) para comandos administrativos do Prisma. Opcional e privada. |

Para entrar pelo ambiente local, autorize `http://localhost:3000/auth/callback` em **Supabase → Authentication → URL Configuration**. Os detalhes estão no [teste do login](docs/teste-login-google.md).

O app lê e grava os dados pelo cliente Supabase com a sessão do usuário, e o banco aplica RLS por `auth.uid()`. O Prisma fica como conexão administrativa: o schema não tem modelos e as páginas não o usam.

## Verificações

```bash
npx tsc --noEmit          # tipos
npm run lint              # ESLint
node --test tests/*.test.mjs   # regras financeiras
npm run build             # build de produção
```

Os testes SQL ficam em `supabase/tests/`. `personal_security_baseline.sql` só faz leituras e pode rodar em produção para confirmar RLS, permissões, funções e Storage. Os demais usam identidades fictícias em transações revertidas e devem rodar numa instância isolada com as migrações aplicadas.

## Banco de dados

As mudanças de schema entram como novas migrações em `supabase/migrations/`, compatíveis com os dados existentes. Nunca edite uma migração já aplicada. Em produção, aplique a migração antes de publicar o código que depende dela, só depois de aprovada, e registre a versão em `supabase_migrations.schema_migrations`. As tabelas do espaço pessoal usam a política `owner_access`, e as funções do banco rodam como `security invoker` com `search_path` vazio.

## Processo de trabalho e publicação

1. Registre a especificação em `docs/espaco-financeiro-pessoal.md`: objetivo, regras, critérios de aceite e casos de erro.
2. Implemente reaproveitando os componentes, módulos e padrões existentes, e rode as verificações acima.
3. Apresente o escopo, as verificações e as pendências e aguarde a aprovação.
4. Com a aprovação, faça o commit só dos arquivos aprovados na `main` e envie ao GitHub. O push dispara o deploy de produção na Vercel. Acompanhe até o resultado e informe o commit, o status e o link do deploy.
