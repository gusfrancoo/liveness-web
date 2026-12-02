<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Padrões de interface

- Preserve a paleta atual: azul nas ações e estados ativos, superfícies brancas e fundo slate claro.
- HeroUI é a biblioteca atual. Não migre para MUI apenas para mudar a aparência; avalie a troca quando houver uma necessidade concreta de componentes ou comportamento.
- Siga a composição de páginas do Wi-Fi e Vision sem copiar identidade visual ou componentes proprietários.
- Use `components/shared/page-header.tsx` nas páginas: um `h1` direto, descrição curta quando útil e ações à direita no desktop, empilhadas no celular. Evite chamadas de marketing, títulos de boas-vindas e rótulos decorativos acima do título.
- Use `components/shared/content-card.tsx` para seções com título interno `h2`, cabeçalho separado por borda e conteúdo com espaçamento consistente. Evite cards aninhados e grades de cards sem função.
- O AppShell centraliza a largura máxima de 1440px e os recuos de 16px no celular, 24px no tablet e 32px no desktop. Não repita esse container nos módulos.
- Mantenha o menu em drawer abaixo de `lg`. Ações devem quebrar ou empilhar sem criar rolagem horizontal; textos longos precisam quebrar dentro do espaço disponível.
- Priorize hierarquia, alinhamento e densidade de sistema administrativo. Evite excesso de gradientes, brilhos, blur, sombras, ícones decorativos e textos vagos.
- Use Tailwind nos componentes para layout, responsividade e estados. Reserve `app/globals.css` para importações, tema e estilos base.
- Use `components/shared/input.tsx` nos campos de texto, email e senha. Ele centraliza a aparência sobre o Input do HeroUI; não replique estilos de input nos módulos nem os sobrescreva globalmente.
- Rotas ficam pequenas em `app`; funcionalidades em `modules`; componentes compartilhados somente quando houver reutilização real.
- Preserve acessibilidade, contraste, foco visível, teclado e semântica. Valide visualmente em navegador nas larguras mobile, tablet e desktop; lint e TypeScript não comprovam responsividade.

## Convenções de desenvolvimento

- Use TypeScript em modo strict, contratos explícitos e imports pelo alias `@/`. Evite `any`; refine `unknown` nas fronteiras externas.
- Arquivos e pastas em kebab-case, componentes e tipos em PascalCase, funções e variáveis em camelCase.
- Preserve a formatação atual dos arquivos e as regras do ESLint. Prettier ainda não está configurado neste projeto.
- Mantenha `app` para rotas e composição de layouts. A dependência é `app -> modules`; módulos não importam implementações de `app`.
- Componentes exclusivos de uma funcionalidade ficam no próprio módulo, em `partials` quando necessário. Tipos, hooks, serviços e utilitários não pertencem a `partials`.
- Extraia componentes e hooks somente quando houver responsabilidade própria ou reutilização real. Não crie pastas, camadas genéricas ou abstrações por antecipação.
- Use `use client` na fronteira que realmente precisa de estado, eventos ou APIs do navegador. Estado local permanece no componente ou hook do módulo; Context apenas para estado realmente compartilhado.

## Integrações HTTP e estado remoto

Axios e TanStack Query são as convenções para integrações com API, seguindo a organização do Wi-Fi e Vision. Clientes ficam em `lib/http`, o QueryClient estável em `components/providers` e contratos em `modules/auth/services`. NextAuth/Auth.js gerencia a sessão e sua restauração; não duplique esse estado em uma query própria. A tela Face Privacy continua usando processamento local.

- A sessão usa NextAuth/Auth.js v5 com Credentials, cookie criptografado HttpOnly/SameSite=Lax e Secure em HTTPS. A configuração fica em `modules/auth/auth.ts` e a rota em `app/api/auth/[...nextauth]/route.ts`. Use `signIn`, `signOut` e `useSession`; não reimplemente a gestão de cookies, CSRF ou sessão. O JWT Java permanece apenas no token interno do Auth.js, nunca no callback público `session`, Context ou storage. O prazo do token Java não é renovado no F5. Novas operações autenticadas por cookie precisam de proteção CSRF equivalente.
- O provider de autenticação compartilha sessão e perfil; o layout de aplicação usa `ProtectedRoute`. A proteção visual não substitui a autorização do Spring.

- Centralize o cliente Axios em infraestrutura compartilhada, com base URL configurável. Reutilize a mesma configuração nos serviços; não crie clientes independentes em componentes.
- Centralize endpoints, verbos, parâmetros e tipos de entrada/saída em `services`. Páginas e componentes visuais não fazem chamadas HTTP diretamente.
- Use TanStack Query para consultas, mutations, cache e estados de dados remotos no cliente. Configure um QueryClient estável em um provider compartilhado ao introduzir a integração.
- Inclua nas query keys todos os parâmetros que alteram a consulta, como filtros, paginação e identificadores. Após mutations, invalide ou atualize somente os dados relacionados.
- Não use `useEffect` com Axios ou fetch para substituir consultas que pertencem ao TanStack Query. Efeitos de mídia e processamento local continuam nos hooks do módulo.
- Diferencie carregamento, vazio, erro e sucesso. Não esconda falhas com mocks ou fallbacks silenciosos e não invente endpoints, payloads, autenticação ou regras de negócio.
- Não copie interceptors, tokens, configurações de sessão ou regras empresariais dos projetos de referência sem um contrato equivalente neste projeto.
- Bibliotecas de formulário e validação devem ser avaliadas quando houver formulários reais; não instale dependências apenas para reproduzir o package.json de outro projeto.
