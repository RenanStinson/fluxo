This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Banco de dados

### Acesso pessoal

O Supabase Auth gerencia cadastro, confirmação de e-mail e sessões. Em **Authentication → URL Configuration**, configure **Site URL** para a origem da aplicação e autorize a rota `/auth/callback` nas origens usadas, incluindo `http://localhost:3000/auth/callback` no desenvolvimento. Abra o link de confirmação no navegador que iniciou o cadastro.

Para ativar Google, cadastre no cliente OAuth do Google a URL de callback exibida pelo Supabase, configure o Client ID e o Client Secret no provedor **Google** do painel Supabase e habilite-o.

### PostgreSQL

No painel do projeto Supabase, abra **Connect** para copiar as URLs do PostgreSQL. Preencha estas variáveis privadas no `.env.local`:

- `DATABASE_URL` usa o **Transaction pooler** (porta `6543`) para as consultas da aplicação. Acrescente `pgbouncer=true` aos parâmetros da URL.
- `DIRECT_URL` usa o **Session pooler** (porta `5432`) ou a conexão direta para os comandos de migração do Prisma.

Na Vercel, configure `DATABASE_URL` nas variáveis de ambiente do projeto. Forneça `DIRECT_URL` no ambiente em que rodar as migrações.

O `npm install` gera o Prisma Client. Quando alterar `prisma/schema.prisma`, rode `npx prisma generate` para atualizar o cliente.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
