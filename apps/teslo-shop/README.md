# Descripción



## Correr en dev


1. Clonar el repositorio.
2. Crear una copia del ```.env.template``` y renombrarlo a ```.env``` y cambiar las variables de entorno.
3. Instalar dependencias ```npm install```
4. Levantar la base de datos ```docker compose up -d```
5. Correr las migraciones de Primsa ```npx prisma migrate dev```
6. Ejecutar seed ```npm run seed```
7. Correr el proyecto ```npm run dev```
8. Limpiar el localStorage del navegador.




## Correr en prod
## Offline security verification

This maintenance branch uses Node.js 24, Next.js 16 (Webpack build), React 19, Cloudinary SDK 2, Swiper 12 and Zod 4. The existing NextAuth beta.32 is pinned without changing its version. The React 19-compatible PayPal and form wrappers retain the existing capture/USD flow; tests use only synthetic callback responses.

Run `npm ci --ignore-scripts`, `npm run prisma:generate`, `npm audit --audit-level=low`, `npm run lint` and `npm run test:offline`. Prisma generation uses the schema without connecting to a database. The offline test runs Next.js with a fake Prisma client, test-only local font responses, synthetic provider configuration and a fetch guard. No real payment capture, Cloudinary upload/delete, database connection or OAuth/login action is executed. The test `.next` output is not a deployment artifact. Real authentication, checkout, remote asset appearance and browser interaction need separate isolated integration verification. The pre-existing Prisma CLI/client version mismatch is unchanged and the lint `watch()` warning is informational with React Compiler disabled.
