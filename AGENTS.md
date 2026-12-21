# Regras do projeto Fluxo

## Arquitetura e desenvolvimento

- Desenvolva o Fluxo como um monólito modular, com uma aplicação Next.js e uma unidade de deploy. Organize as funcionalidades por domínio. Cada módulo é responsável por suas regras de negócio e expõe operações explícitas para os demais módulos.
- Aplique SOLID ao definir responsabilidades e dependências. Mantenha páginas, ações e handlers focados na entrada e saída de dados. Centralize as regras de negócio no módulo responsável e introduza abstrações quando houver uma necessidade concreta.
- Use desenvolvimento orientado por especificação (SDD). Antes de implementar uma funcionalidade ou mudar um comportamento, registre o objetivo, as regras, os critérios de aceitação e os casos de erro. A especificação pode estar na própria tarefa. Verifique a entrega contra esses critérios.
- No fluxo pessoal, derive a identidade da sessão no servidor e restrinja cada operação ao espaço do usuário autenticado. Valide as permissões da administração geral separadamente.

## Frameworks e rotas

- Siga os recursos e convenções do Next.js App Router da versão instalada. Antes de escrever código, leia o guia local pertinente em `node_modules/next/dist/docs/`. Consulte também a documentação oficial das bibliotecas e frameworks envolvidos sempre que precisar confirmar APIs, compatibilidade ou comportamento.
- Ao criar ou alterar rotas, verifique como os segmentos e layouts se aninham, quais parâmetros chegam à página e quais estados de carregamento, erro e página inexistente se aplicam. Escolha Server Components, Client Components, Server Actions, Route Handlers e Proxy conforme a responsabilidade de cada um.

## Stack obrigatória

- Use o Prisma para os esquemas do banco de dados e os demais recursos de banco: modelos em `prisma/schema.prisma` e migrações em `prisma/migrations/`. Regras que o Prisma não modela (RLS, políticas, permissões, funções, gatilhos, restrições `check` e índices de expressão) entram no SQL da migração. O acesso aos dados do espaço pessoal continua pelo Supabase com RLS.
- Use o Zod para tratar os dados de todos os formulários. O mesmo esquema valida no cliente, para orientar o usuário por campo, e no servidor, que continua sendo a validação de confiança.
- Use o shadcn/ui para compor o frontend e o Motion (`motion/react`) para animações.
- Use os recursos do Next.js da versão instalada para compor páginas, navegação e segurança (layouts, estados de rota, Server Actions, Proxy, metadados e cabeçalhos).
- Consulte a documentação oficial de cada um desses recursos sempre que precisar deles.

## Interface e usabilidade

- Construa a interface com componentes do shadcn/ui. Consulte primeiro os componentes já instalados e o catálogo oficial. Prefira compor ou adaptar essas peças. Crie um componente próprio quando as opções do shadcn/ui não atenderem melhor ao caso e explique o motivo na revisão.
- Siga as boas práticas de frontend e as heurísticas de Nielsen. Use linguagem familiar, mantenha os padrões consistentes e torne visíveis o estado da operação e seu resultado. Previna erros e ofereça meios claros de corrigi-los ou de cancelar uma ação.
- Verifique os fluxos alterados em telas pequenas e grandes, incluindo navegação por teclado, foco visível, rótulos acessíveis e mensagens de erro associadas aos respectivos campos.

## Aprovação e publicação

- Após cada alteração proposta, apresente ao usuário o escopo, as verificações realizadas e eventuais pendências. Pergunte se aprova e aguarde a resposta antes de fazer commit, push ou deploy.
- Com a aprovação explícita, faça imediatamente o commit das mudanças revisadas, envie-o ao GitHub e acompanhe o deploy do mesmo commit na Vercel. Quando o push disparar o deploy integrado, acompanhe essa publicação até o resultado. Informe o identificador do commit, o status e o link do deploy quando disponível.
- Inclua apenas arquivos aprovados. Preserve alterações locais de outros trabalhos e mantenha credenciais fora do Git.
- Se faltar acesso, identifique a operação bloqueada, a conta, o recurso e a permissão necessária. Guie o usuário para concedê-la pelo fluxo oficial do GitHub ou da Vercel e retome a operação já aprovada assim que houver acesso. Senhas e tokens devem permanecer no gerenciador de credenciais.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
