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

A integração com a API Python fica para a próxima etapa.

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
