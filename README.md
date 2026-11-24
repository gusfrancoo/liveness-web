This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Face Privacy

O menu **Laboratório → Face Privacy** abre `/laboratory/face-privacy`.
Use **Iniciar webcam** ou **Selecionar vídeo**, depois **Parar**, **Reiniciar**
ou **Liberar modelo**. A câmera exige localhost ou HTTPS e permissão do navegador.
O arquivo de vídeo é aberto por uma URL local do navegador, sem upload.

O núcleo em `lib/vision` foi copiado do projeto Vision. O SCRFD e o modelo ONNX
permanecem idênticos à referência; o processador agora aguarda a inferência
pendente antes de liberar os recursos. A captura analisada é também a captura
desenhada, com pixelização 6×6 e margem de 15% ao redor das caixas detectadas.

`modules/face-privacy` contém a tela HeroUI e o ciclo de vida de mídia/modelo,
incluindo cancelamento de inicializações, encerramento de tracks e revogação
de object URLs. O runtime é importado somente por uma ação no cliente.

`onnxruntime-web` está fixado em 1.29.0, a versão usada no Vision.
`postinstall`, `predev` e `prebuild` copiam seus artefatos WASM/MJS para
`public/onnx` (gerado e ignorado pelo Git). O runtime usa uma thread e assets
locais. O modelo está em `public/models/scrfd`.

Validação em 17/11/2026: TypeScript e build de produção passaram; lint sem erros
(um aviso preexistente em `components/layouts/app-shell.tsx`). No navegador,
o modelo carregou e processou um vídeo sintético sem rostos; reiniciar, parar e
liberar o modelo foram observados. Verificação isolada do processador confirmou
frame/máscara correspondentes, pixelização, margem, descarte após cancelamento
e espera da inferência ao descartar recursos. Qualidade visual com rostos reais,
webcam física e desempenho comparativo ainda precisam de validação.

A integração facial com a API Python permanece pendente.

## Login

`/login` autentica por email/senha na API Java. Após o login, o frontend consulta
`GET /api/v1/users/me` para identificar a conta autenticada e abre a visão geral.
O menu da conta exibe nome e email reais e permite sair.

Configuração da API:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8081/api/v1
```

Essa é a URL padrão. Para alterar, copie `.env.example` para `.env.local`, ajuste
o endereço e reinicie o frontend. A variável é pública e não deve conter segredos.
A API Java deve estar em execução e permitir a origem do frontend em
`CORS_ALLOWED_ORIGINS` (padrão `http://localhost:3000`). Para configurar banco,
chaves e administrador inicial, siga o README do projeto irmão
`../portifolio-dev-api`. Não há cadastro público nem credenciais padrão.

O cliente Axios é compartilhado em `lib/http/api-client.ts`. Os endpoints e tipos
ficam em `modules/auth/services/auth-service.ts`. O TanStack Query gerencia a
mutation de login e a consulta do perfil; o QueryClient é criado uma única vez no
provider. O token vai explicitamente no header Bearer da consulta autenticada,
sem alterar os defaults globais do Axios. A chave do perfil usa um identificador
da sessão, sem incluir o JWT.

A sessão e o JWT ficam somente em memória. Recarregar ou abrir outra aba exige
novo login. Sair limpa sessão e cache do perfil e cancela consultas pendentes.
A expiração informada pela API e um 401 na consulta autenticada encerram a sessão.
Não há refresh token; logout local não revoga um JWT já emitido no backend.
Erros de rede e 403 exibem ações para tentar novamente ou voltar ao login,
sem liberar o conteúdo protegido ou simular dados.

O layout `(app)` protege visão geral, Meu perfil e Face Privacy. O bloqueio no cliente
protege a navegação; a autorização dos dados continua sendo responsabilidade da
API Java. Captura facial e CRUD administrativo são itens posteriores.

## Meu perfil

A opção **Meu perfil** no popup da conta abre `/profile`, sem um novo item na
sidebar. No celular, selecionar essa opção também fecha o drawer de navegação.
A tela fica em `modules/auth/profile.tsx` e usa `PageHeader` e `ContentCard`.
Segue a composição do perfil do Vision: menu local à esquerda e conteúdo à direita
no desktop, empilhados em telas menores. As opções são **Dados do perfil**,
**Trocar senha** e **Coleta facial**, com indicação da opção ativa.

Nome, email e perfis vêm da consulta `/users/me` já gerenciada pelo
`AuthProvider`; não há outra chamada ou cache para a tela. Carregamento, erros e
ausência de sessão continuam sob responsabilidade do `ProtectedRoute` existente.
O painel de dados usa avatar com iniciais e campos somente leitura, mantendo os
perfil de acesso em uma linha compacta; códigos de permissões não são exibidos.
Nesta etapa, troca de senha e coleta facial
exibem sua disponibilidade futura, sem formulários, câmera ou chamadas de API.
Edição de dados, troca de senha e captura facial serão implementadas separadamente.

Validação em 23/11/2026: login com API real, credenciais inválidas, identificação
da conta e logout observados no Chrome. Revisão visual do login em desktop
(1280px), tablet (768px) e celular (390px), incluindo drawer e menu da conta.
A automação foi interrompida com Escape antes
da observação da expiração automática na interface. A API possui teste de JWT
expirado; isso não substitui a observação do temporizador no navegador.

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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
