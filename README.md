# Fluxo

Fluxo é um espaço de finanças pessoais organizado por mês. Cada pessoa entra com a conta Google ou com e-mail e senha e registra receitas e despesas únicas, recorrentes ou parceladas. O app mostra o saldo de cada mês, o extrato com edição e exclusão, categorias e tipos personalizáveis e uma aparência própria (tema, cor, transparência e imagem de fundo).

Produção: <https://fluxo-eight-beryl.vercel.app>

## Documentação

- [Especificação do espaço financeiro pessoal](docs/espaco-financeiro-pessoal.md): regras, critérios de aceite e decisões de cada funcionalidade.
- [Backlog de evolução e política Beta](docs/backlog.md): pesquisa de aplicativos similares, etapas propostas e critérios para testar e liberar cada novidade.
- [Teste do login](docs/teste-login-google.md): configuração do Google e do Supabase Auth e roteiro de validação.
- [AGENTS.md](AGENTS.md): regras de arquitetura, interface e publicação do projeto.

## Tecnologias

- Next.js 16 (App Router, Cache Components, Server Actions e `proxy.ts`) com React 19 e TypeScript.
- Supabase: Auth para login e sessão, PostgreSQL com RLS para os dados e Storage para a imagem de fundo.
- Interface com shadcn/ui (Radix), Tailwind CSS 4, ícones lucide e animações com Motion.
- Prisma para o esquema do banco: modelos em `prisma/schema.prisma` e migrações SQL em `prisma/migrations/`.
- Validação com Zod nos formulários, no navegador e nas Server Actions, com erros por campo. Valores em centavos inteiros e competência no formato `AAAA-MM`, no fuso de São Paulo.
- Deploy na Vercel, integrado ao GitHub.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `app/` | Rotas. `/` é a página inicial pública, `/login` faz a entrada e `/auth/callback` conclui o login. |
| `app/(espaco)/` | Rotas privadas com layout comum: `dashboard`, `extrato`, `lancamentos/novo` e `configuracoes`, cada uma com o próprio `loading.tsx`. |
| `components/ui/` | Componentes do shadcn/ui. |
| `components/personal/`, `components/landing/` | Componentes do espaço pessoal e da página inicial. |
| `lib/personal/` | Regras do domínio: modelo e validação, períodos e parcelas, extrato, aparência, leitura de dados e Server Actions. |
| `lib/forms.ts`, `lib/security/`, `lib/site.ts` | Validação de formulários com Zod, cabeçalhos de segurança e endereço público do site. |
| `lib/supabase/`, `lib/auth/` | Clientes Supabase do navegador e do servidor, sessão, perfil e validação do login. |
| `proxy.ts` | Renova a sessão nas rotas privadas e impede cache compartilhado. |
| `prisma/` | `schema.prisma`, migrações SQL (tabelas, RLS, funções e Storage) e a réplica local do Supabase usada nas verificações. |
| `supabase/tests/` | Testes SQL de isolamento e segurança. |
| `scripts/db-replica.mjs` | Réplica local do banco (PGlite) para conferir o esquema e rodar os testes SQL sem tocar na produção. |
| `tests/` | Testes das regras com o executor nativo do Node. |
| `.github/workflows/` | CI a cada push e o workflow manual de migrações. |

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
| `DIRECT_URL` | Conexão de sessão (porta 5432) usada pelo Prisma Migrate. Privada; no GitHub, fica como segredo do ambiente `production`. |

Para entrar pelo ambiente local, autorize `http://localhost:3000/auth/callback` em **Supabase → Authentication → URL Configuration**. Os detalhes estão no [teste do login](docs/teste-login-google.md).

O app lê e grava os dados pelo cliente Supabase com a sessão do usuário, e o banco aplica RLS por `auth.uid()`. O Prisma controla o esquema e as migrações. As páginas não consultam dados por ele.

## Verificações

```bash
npm run check     # tudo abaixo, menos o build
npm run typecheck # tipos
npm run lint      # ESLint
npm test          # regras financeiras, formulários e cabeçalhos
npm run db:check  # schema.prisma igual às migrações (réplica local)
npm run db:test   # testes SQL de RLS, isolamento e segurança (réplica local)
npm run build     # build de produção
```

O CI (`.github/workflows/ci.yml`) roda as mesmas verificações e o build a cada push e pull request. Os testes SQL ficam em `supabase/tests/` e rodam na réplica local. `personal_security_baseline.sql` só faz leituras e também pode rodar em produção para confirmar RLS, permissões, funções e Storage.

## Banco de dados

O Prisma controla o esquema. Para mudar o banco:

1. Altere `prisma/schema.prisma`.
2. Rode `npm run db:diff` para gerar o SQL e crie `prisma/migrations/<AAAAMMDDhhmmss>_<nome>/migration.sql` com ele, mais o que o Prisma não modela: RLS com a política `owner_access`, permissões, funções (`security invoker` e `search_path` vazio), gatilhos, restrições `check` e índices de expressão.
3. Confirme com `npm run db:check` e `npm run db:test`.
4. Depois da aprovação, aplique a mudança em produção pelo workflow manual **Migrações do banco**, que roda `prisma migrate deploy`. Faça isso antes de publicar o código que depende da mudança.
   - **Segredo:** o workflow usa o segredo `DIRECT_URL`, que fica no ambiente `production` do GitHub (**Settings → Environments → production → Environment secrets**). O valor é a conexão de sessão do Supabase, na porta 5432, com `sslrootcert=prisma/certs/supabase-ca.crt`.
   - **Primeira etapa:** o workflow confere o segredo sem imprimir o valor. Se o segredo faltar, não for uma URL PostgreSQL ou apontar para um certificado fora do repositório, o workflow para com uma mensagem que diz o que corrigir.

As migrações precisam ser compatíveis com os dados existentes. Nunca edite uma migração já aplicada, porque o Prisma confere o checksum de cada arquivo. O histórico do Prisma fica no esquema `prisma_migrations`, fora da API pública do Supabase.

## Processo de trabalho e publicação

1. Registre a especificação em `docs/espaco-financeiro-pessoal.md`: objetivo, regras, critérios de aceite e casos de erro.
2. Implemente reaproveitando os componentes, módulos e padrões existentes, e rode as verificações acima.
3. Apresente o escopo, as verificações e as pendências e aguarde a aprovação.
4. Com a aprovação, faça o commit só dos arquivos aprovados na `main` e envie ao GitHub. O push dispara o deploy de produção na Vercel. Acompanhe até o resultado e informe o commit, o status e o link do deploy.
