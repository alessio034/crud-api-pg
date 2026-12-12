# CRUD API de Usuarios con NestJS + PostgreSQL

API REST para **listar, crear, mostrar, modificar y eliminar usuarios**, hecha con **NestJS**, **TypeORM** y **PostgreSQL**. Incluye la documentación de la API con **Swagger**.

Esta guía explica cómo crear el proyecto **desde cero, paso a paso**.

---

## Índice

1. [Requisitos](#1-requisitos)
2. [Crear el proyecto NestJS](#2-crear-el-proyecto-nestjs)
3. [Instalar las dependencias](#3-instalar-las-dependencias)
4. [Crear la base de datos](#4-crear-la-base-de-datos)
5. [Conectar NestJS con PostgreSQL](#5-conectar-nestjs-con-postgresql)
6. [Generar el módulo de usuario](#6-generar-el-módulo-de-usuario)
7. [Crear la entidad Usuario](#7-crear-la-entidad-usuario)
8. [Registrar la entidad en el módulo](#8-registrar-la-entidad-en-el-módulo)
9. [Escribir el servicio](#9-escribir-el-servicio)
10. [Escribir el controlador](#10-escribir-el-controlador)
11. [Agregar Swagger](#11-agregar-swagger)
12. [Ejecutar el proyecto](#12-ejecutar-el-proyecto)
13. [Probar los endpoints](#13-probar-los-endpoints)
14. [Pruebas unitarias](#14-pruebas-unitarias)
15. [Estructura final](#15-estructura-final)

---

## 1. Requisitos

Antes de empezar, instala:

| Herramienta | Versión usada | Comprobar con |
|---|---|---|
| [Node.js](https://nodejs.org) | 24 o superior | `node -v` |
| npm | viene con Node | `npm -v` |
| [PostgreSQL](https://www.postgresql.org/download/) | 14 o superior | `psql --version` |
| Un editor (VS Code recomendado) | — | — |

Opcional, para probar la API:
- Extensión **REST Client** de VS Code (para usar el archivo `docs/usuario.rest`), o
- **Postman**.

---

## 2. Crear el proyecto NestJS

Instala el CLI de Nest de forma global y crea el proyecto:

```bash
npm install -g @nestjs/cli
nest new crud-api-pg
```

Cuando pregunte por el gestor de paquetes, elige **npm**. Luego entra a la carpeta:

```bash
cd crud-api-pg
```

> **Nota:** las versiones actuales de NestJS (v12) crean proyectos **ESM**. Por eso los `import` de archivos propios terminan en **`.js`** aunque el archivo sea `.ts`, por ejemplo:
> `import { UsuarioService } from './usuario.service.js';`

---

## 3. Instalar las dependencias

```bash
# TypeORM + driver de PostgreSQL
npm install @nestjs/typeorm typeorm pg

# Swagger (documentación de la API)
npm install @nestjs/swagger
```

| Paquete | Para qué sirve |
|---|---|
| `@nestjs/typeorm` | Integra TypeORM con NestJS |
| `typeorm` | ORM: convierte clases en tablas y hace las consultas |
| `pg` | Driver para conectarse a PostgreSQL |
| `@nestjs/swagger` | Genera la documentación interactiva en `/docs` |

---

## 4. Crear la base de datos

Abre `psql` (o pgAdmin) y crea la base de datos:

```sql
CREATE DATABASE bd_crud_usuarios;
```

No hace falta crear la tabla: TypeORM la crea sola a partir de la entidad (paso 7) gracias a `synchronize: true`.

---

## 5. Conectar NestJS con PostgreSQL

Edita `src/app.module.ts` y agrega `TypeOrmModule.forRoot(...)` con los datos de tu servidor:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsuarioModule } from './usuario/usuario.module.js';
import { Usuario } from './usuario/entities/usuario.entity.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: '',                  // ← pon aquí tu contraseña de Postgres
      database: 'bd_crud_usuarios',
      entities: [Usuario],
      synchronize: true,             // crea/actualiza las tablas automáticamente
    }),
    UsuarioModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

> ⚠️ `synchronize: true` es cómodo para aprender y desarrollar, pero **no se usa en producción**: puede borrar columnas o datos si cambias la entidad. En producción se usan *migraciones*.

> Este archivo importa `UsuarioModule` y `Usuario`, que todavía no existen. Se crean en los pasos 6 y 7; hasta entonces el editor marcará error.

---

## 6. Generar el módulo de usuario

Usa el CLI de Nest para generar el módulo, el controlador y el servicio:

```bash
nest g module usuario
nest g controller usuario --no-spec
nest g service usuario --no-spec
```

Esto crea la carpeta `src/usuario/` con:

```
src/usuario/
├── usuario.controller.ts
├── usuario.module.ts
└── usuario.service.ts
```

> Si el CLI agrega automáticamente `UsuarioModule` a `app.module.ts`, revisa que no quede importado dos veces.

---

## 7. Crear la entidad Usuario

La **entidad** describe la tabla. Crea el archivo `src/usuario/entities/usuario.entity.ts`:

```ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('usuarios')          // nombre de la tabla
export class Usuario {
  @PrimaryGeneratedColumn()  // id autoincremental
  id: number;

  @Column()
  nombre: string;

  @Column()
  correo: string;

  @Column()
  clave: string;
}
```

Cuando arranques la app, TypeORM creará la tabla `usuarios` con las columnas `id`, `nombre`, `correo` y `clave`.

---

## 8. Registrar la entidad en el módulo

En `src/usuario/usuario.module.ts` usa `TypeOrmModule.forFeature` para que el servicio pueda usar el repositorio de `Usuario`:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioController } from './usuario.controller.js';
import { UsuarioService } from './usuario.service.js';
import { Usuario } from './entities/usuario.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])],   // entidades que usa este módulo
  controllers: [UsuarioController],
  providers: [UsuarioService],
})
export class UsuarioModule {}
```

---

## 9. Escribir el servicio

El **servicio** contiene la lógica y habla con la base de datos a través del **repositorio** (`Repository<Usuario>`).

`src/usuario/usuario.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private userRepo: Repository<Usuario>,
  ) {}

  // GET /usuario
  listar() {
    return this.userRepo.find();
  }

  // POST /usuario
  async guardar(datos: any) {
    const user = this.userRepo.create(datos);   // "normaliza" los datos
    return await this.userRepo.save(user);      // guarda
  }

  // GET /usuario/:id
  mostrar(id: number) {
    return this.userRepo.findOne({ where: { id } });
  }

  // PUT /usuario/:id
  async modificar(id: number, datos: any) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    const { id: _ignorado, ...cambios } = datos ?? {};  // no permitir cambiar el id
    this.userRepo.merge(user, cambios);                 // aplica los cambios
    return await this.userRepo.save(user);              // guarda y devuelve el usuario
  }

  // DELETE /usuario/:id
  async eliminar(id: number) {
    const resultado = await this.userRepo.delete(id);
    if (!resultado.affected) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return { mensaje: `Usuario ${id} eliminado` };
  }
}
```

| Método del repositorio | Qué hace |
|---|---|
| `find()` | Devuelve todos los registros |
| `findOne({ where })` | Busca un registro |
| `create(datos)` | Crea una instancia de la entidad (no guarda) |
| `save(entidad)` | Inserta o actualiza en la BD |
| `merge(entidad, cambios)` | Copia los cambios sobre la entidad |
| `delete(id)` | Borra por id; `affected` indica cuántas filas se borraron |

`NotFoundException` hace que Nest responda con **404** cuando el usuario no existe.

---

## 10. Escribir el controlador

El **controlador** define las rutas HTTP y llama al servicio.

`src/usuario/usuario.controller.ts`:

```ts
import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe } from '@nestjs/common';
import { UsuarioService } from './usuario.service.js';

@Controller()
export class UsuarioController {
  constructor(private userService: UsuarioService) {}

  @Get('/usuario')
  funListado() {
    return this.userService.listar();
  }

  @Post('/usuario')
  funGuardar(@Body() datos: any) {
    return this.userService.guardar(datos);
  }

  @Get('/usuario/:id')
  funMostrar(@Param('id', ParseIntPipe) id: number) {
    return this.userService.mostrar(id);
  }

  @Put('/usuario/:id')
  funModificar(@Param('id', ParseIntPipe) id: number, @Body() datos: any) {
    return this.userService.modificar(id, datos);
  }

  @Delete('/usuario/:id')
  funEliminar(@Param('id', ParseIntPipe) id: number) {
    return this.userService.eliminar(id);
  }
}
```

> **¿Por qué `ParseIntPipe`?** Lo que viene en la URL (`/usuario/3`) siempre llega como **texto** (`"3"`), aunque escribas `id: number`. `ParseIntPipe` lo convierte a número y, si no es un número (`/usuario/abc`), responde **400 Bad Request**.

---

## 11. Agregar Swagger

En `src/main.ts` configura Swagger para tener la documentación en `/docs`:

```ts
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Backend API')
    .setDescription('CRUD usuarios')
    .setVersion('1.0')
    .addTag('usuarios')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory);   // la doc queda en /docs

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

---

## 12. Ejecutar el proyecto

```bash
# modo desarrollo (se reinicia solo al guardar cambios)
npm run start:dev
```

Si todo está bien verás en la consola algo como `Nest application successfully started`, y la tabla `usuarios` se habrá creado en `bd_crud_usuarios`.

- API: <http://localhost:3000/usuario>
- Swagger: <http://localhost:3000/docs>

Otros comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run start` | Arranca sin recarga automática |
| `npm run build` | Compila a la carpeta `dist/` |
| `npm run start:prod` | Ejecuta la versión compilada |
| `npm test` | Ejecuta las pruebas unitarias |

---

## 13. Probar los endpoints

| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| `GET` | `/usuario` | — | Lista de usuarios |
| `POST` | `/usuario` | `{ "nombre", "correo", "clave" }` | Usuario creado |
| `GET` | `/usuario/:id` | — | Un usuario |
| `PUT` | `/usuario/:id` | Campos a cambiar | Usuario actualizado (404 si no existe) |
| `DELETE` | `/usuario/:id` | — | `{ "mensaje": "Usuario X eliminado" }` (404 si no existe) |

### Con REST Client (VS Code)

Abre [docs/usuario.rest](docs/usuario.rest) y haz clic en **Send Request** encima de cada petición:

```http
### Guardar
POST http://127.0.0.1:3000/usuario
Content-Type: application/json

{
  "nombre": "Cisco",
  "correo": "Cisco@mail.com",
  "clave": "Cisco54321"
}

### Modificar
PUT http://127.0.0.1:3000/usuario/1
Content-Type: application/json

{
  "nombre": "Cisco Marenco"
}

### Eliminar
DELETE http://127.0.0.1:3000/usuario/1
```

### Con Swagger

Entra a <http://localhost:3000/docs>, abre un endpoint, pulsa **Try it out** y luego **Execute**.

---

## 14. Pruebas unitarias

El proyecto usa **Vitest**. Las pruebas van junto al código con el nombre `*.spec.ts`; por ejemplo [src/usuario/usuario.service.spec.ts](src/usuario/usuario.service.spec.ts) prueba `modificar` y `eliminar` usando un repositorio simulado con `vi.fn()` (no necesita la base de datos).

```bash
npm test
```

---

## 15. Estructura final

```
crud-api-pg/
├── docs/
│   └── usuario.rest              # peticiones de prueba (REST Client)
├── src/
│   ├── usuario/
│   │   ├── entities/
│   │   │   └── usuario.entity.ts # tabla "usuarios"
│   │   ├── usuario.controller.ts # rutas HTTP
│   │   ├── usuario.module.ts     # módulo + TypeOrmModule.forFeature
│   │   ├── usuario.service.ts    # lógica CRUD
│   │   └── usuario.service.spec.ts
│   ├── app.module.ts             # conexión a PostgreSQL
│   └── main.ts                   # arranque + Swagger
├── test/                         # pruebas e2e
└── package.json
```

---

## Problemas comunes

| Error | Causa / solución |
|---|---|
| `password authentication failed for user "postgres"` | La contraseña en `app.module.ts` no es la de tu Postgres. |
| `database "bd_crud_usuarios" does not exist` | Falta el paso 4: crear la base de datos. |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL no está encendido o usa otro puerto. |
| `Cannot find module './usuario.service'` | En proyectos ESM el import debe terminar en `.js`. |
| `Nest can't resolve dependencies of the UsuarioService` | Falta `TypeOrmModule.forFeature([Usuario])` en `usuario.module.ts`. |
| Al modificar o eliminar llega `400 Bad Request` | El `id` de la URL no es un número. |
