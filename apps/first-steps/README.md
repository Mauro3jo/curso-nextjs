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

## Offline security verification

This maintenance branch uses Node.js 24, the standalone Next.js Webpack build and ESLint CLI. Run `npm ci`, `npm audit --audit-level=low`, `npm run lint` and `npm run test:offline` to verify the dependency tree and the four static routes without reaching external services.

The offline test uses Next.js' test-only Google Fonts response fixture and a local fallback instead of the real Inter font. Its `.next` output is not a deployment artifact and does not verify font appearance. The normal `npm run build` retains the original Inter font configuration and needs the real Google Fonts response; use a new normal build for deployment.
