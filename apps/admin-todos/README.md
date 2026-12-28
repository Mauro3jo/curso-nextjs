# Development
Pasos para levantar la app en desarrollo


1. Levantar la base de datos
```
docker compose up -d
```

2. Crear una copia de el .env.template y renombrarlo a .env
3. Reemplazar las variables de entorno
4. Ejecutar el comando ```npm install``` para reconstruir los módulos de node
5. Ejecutar el comando ```npm run dev``` para ejecutar aplicación en desarrollo
6. Ejecutar estos comandos de Prisma
```
npx prisma migrate dev
npx prisma generate
```
7. Ejecutar el SEED para [crear la base de datos local](localhost:3000/api/seed)


## Nota: Usuario por defecto
__usuario:__  test1@google.com
__password:__ 123456


# Prisma commnads
```
npx prisma init
npx prisma migrate dev
npx prisma generate

```



# Prod


# Stage

## Offline security verification

This maintenance branch uses Node.js 24, Next.js 16 (Webpack build), React 19 and the stable NextAuth 4 Prisma adapter (`@next-auth/prisma-adapter`). Its regenerated lock keeps the unaffected direct dependencies at their previously resolved versions and no longer resolves the unused vulnerable optional `@auth/core` peer.

Run `npm ci --ignore-scripts`, `npm run prisma:generate`, `npm audit --audit-level=low`, `npm run lint` and `npm run test:offline`. Prisma generation reads the schema, not a database. The tests mock data and authentication interfaces, then build with a test-only local font response and exercise anonymous HTTP routes with synthetic OAuth configuration and an intentionally unreachable loopback database URL. No actual database login, third-party OAuth login, remote images or Inter font appearance is verified. The test `.next` output is not a deployment artifact; verify real infrastructure in an explicitly isolated environment before use.
