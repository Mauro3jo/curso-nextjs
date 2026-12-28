This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

## Offline security verification

The maintenance branch uses Node.js 24, Next.js 16 (Webpack build), React 19, Redux Toolkit 2 and React Redux 9. Run `npm ci --ignore-scripts`, `npm audit --audit-level=low`, `npm run lint` and `npm run test:offline` to verify the dependency tree, state reducers, prerendering and dashboard routes with synthetic data.

The offline test runs its own loopback PokeAPI fixture and a test-only local font response, and rejects external fetch requests. It does not download the real Pokémon assets, avatar or Inter font. The generated `.next` directory is not a deployment artifact and does not establish visual fidelity of remote assets. The normal build retains the original API, image and font configuration and needs the real external responses.
