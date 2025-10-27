# Conectar la app a MySQL — Guía paso a paso

Esta guía muestra cómo conectar la aplicación a una base de datos MySQL usando Prisma (recomendado), crear las tablas principales, ejecutar migraciones y cómo adaptar el backend para usar la base de datos (incluye el flujo de restablecer contraseña que ya agregamos).

> Nota: la app actualmente contiene un servidor Express en `server/` y un cliente React en `client/`. Vamos a mantener esa separación: Prisma y la conexión a MySQL se colocarán en el código del servidor.

---

## Requisitos previos

- Base de datos MySQL accesible (puede ser por IP). Ejemplo de URL/DSN: `mysql://user:password@1.2.3.4:3306/mydb`.
- Node 16+ y npm/yarn/pnpm.
- Acceso para agregar variables de entorno (ej. `MYSQL_URL`).

---

## 1) Guardar la URL de conexión en variables de entorno

Recomiendo usar una sola variable `MYSQL_URL` (DSN):

- Ejemplo: `mysql://app_user:secret@1.2.3.4:3306/qr_inventory`

Localmente, crea un archivo `.env` en la raíz (no lo comites):

```
# .env (en la raíz del repo)
MYSQL_URL="mysql://app_user:secret@1.2.3.4:3306/qr_inventory"
APP_URL=http://localhost:5173
SMTP_HOST=  # opcional para envío de mails
...
```

En entornos gestionados (Fly/Netlify/Heroku), añade `MYSQL_URL` en las variables de entorno del servicio.

---

## 2) Instalar Prisma (en el proyecto server)

Ejecuta desde la raíz del repo:

```bash
# instala Prisma (dev) y @prisma/client (runtime)
npm install -D prisma
npm install @prisma/client
# o con pnpm: pnpm add -D prisma && pnpm add @prisma/client
```

Inicializa Prisma (esto generará `prisma/schema.prisma`):

```bash
npx prisma init --datasource-provider mysql
```

Esto crea `prisma/schema.prisma` y un `.env.example`.

---

## 3) Definir el schema de datos (ejemplo)

Reemplaza el contenido de `prisma/schema.prisma` por algo como lo siguiente (ejemplo básico con usuarios y tokens de restablecimiento):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("MYSQL_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  password  String
  name      String?
  role      String?  // admin | user | registrar
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  // Relacion con tokens
  resetTokens ResetToken[]
}

model ResetToken {
  id        Int      @id @default(autoincrement())
  token     String   @unique
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  expiresAt DateTime
}

// Opcional: items/inventory
model Item {
  id         Int      @id @default(autoincrement())
  name       String
  sku        String   @unique
  quantity   Int
  location   String?
  photos     String?  // JSON string array or use a separate table
  qr         String?
  updatedAt  DateTime @updatedAt
}
```

> Ajusta los modelos según tus necesidades.

---

## 4) Ejecutar migraciones y generar el cliente

Con la variable `MYSQL_URL` en `.env` (o en tu entorno), crea la primera migración:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

- En producción usa `npx prisma migrate deploy`.

---

## 5) Añadir Prisma Client y utilidad de conexión en el servidor

Crea `server/db/prisma.ts` con contenido:

```ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export default prisma;
```

En tus rutas (por ejemplo `server/routes/auth.ts`), importa `prisma` y úsalo:

```ts
import prisma from "../db/prisma";

// crear token
const token = /* generar token */;
await prisma.resetToken.create({ data: { token, userId, expiresAt } });
```

---

## 6) Actualizar endpoint `POST /api/auth/forgot` para almacenar token en BD

En lugar de solo devolver el `resetUrl`, crea un registro en la tabla `ResetToken` con `expiresAt` (p. ej. +1h) y envía el correo con el link `APP_URL/reset-password?token=...`.

Si no encuentras usuario por email/username, no reveles información sensible: responde siempre con un mensaje genérico "Si el usuario existe, hemos enviado un correo".

---

## 7) Implementar la página /reset-password (ya creada en el cliente)

- La ruta `/reset-password?token=...` que añadimos verifica el token en el servidor.
- Crea un endpoint `POST /api/auth/reset` que acepte `{ token, username, newPassword }` y haga:
  1. Buscar token en DB, comprobar `expiresAt` y relacionar con `userId`.
  2. Actualizar la contraseña del usuario (hasheada en producción; en demo se guarda en texto).
  3. Borrar el token (o marcar usado).

Ejemplo API (esquema):

```
POST /api/auth/reset
Body: { token, username, newPassword }
```

---

## 8) Migrar usuarios desde localStorage (opcional)

Si quieres migrar los usuarios que actualmente están en localStorage (cliente) a la base de datos, tienes dos opciones:

- Opción A (recomendada para pocas cuentas): exporta manualmente la lista desde la consola del navegador y usa un script server-side para insertarlos.
- Opción B (automatizada): crear un endpoint temporal `POST /api/debug/import-users` que reciba una lista de usuarios (JSON) y los inserte en la tabla `User`.

Ejemplo SQL para insertar un usuario:

```sql
INSERT INTO User (username, password, name, role) VALUES ('admin','123456','Administrador','admin');
```

---

## 9) Probar la conexión

- Localmente: `npx prisma studio` para ver tablas.
- Test rápido desde node:

```js
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  console.log(await prisma.user.findMany());
  process.exit();
})();
```

---

## 10) Producción y seguridad

- Hashea contraseñas con bcrypt antes de guardar.
- Protege la variable `MYSQL_URL` (no la comites).
- Usa TLS si tu servidor MySQL lo soporta.
- Limita acceso a la base de datos por IP si es posible.

---

## 11) Resumen de comandos principales

```bash
# instalar prisma y client
npm install -D prisma
npm install @prisma/client

# inicializar prisma
npx prisma init --datasource-provider mysql

# definir schema (ver arriba)

# migrar y generar
npx prisma migrate dev --name init
npx prisma generate

# en produccion
npx prisma migrate deploy
```

---

Si quieres, puedo:

- Generar el `prisma/schema.prisma` en el repo y crear `server/db/prisma.ts` y cambiar los endpoints de `server/routes/auth.ts` para usar la DB.
- Crear un script temporal para importar usuarios desde JSON.

Dime si quieres que haga esos cambios y pásame la variable `MYSQL_URL` (o autoriza que la agregue con DevServerControl).
