# CRUD API de Usuarios con NestJS + PostgreSQL

API REST para **listar, crear, mostrar, modificar y eliminar usuarios**, hecha con **NestJS**, **TypeORM** y **PostgreSQL**. Valida los datos de entrada con **DTOs** (`class-validator`) e incluye la documentación de la API con **Swagger**.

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
9. [Crear los DTOs (validación)](#9-crear-los-dtos-validación)
10. [Escribir el servicio](#10-escribir-el-servicio)
11. [Escribir el controlador](#11-escribir-el-controlador)
12. [Configurar `main.ts`: validación global y Swagger](#12-configurar-maints-validación-global-y-swagger)
13. [Ejecutar el proyecto](#13-ejecutar-el-proyecto)
14. [Probar los endpoints](#14-probar-los-endpoints)
15. [Pruebas unitarias](#15-pruebas-unitarias)
16. [Estructura final](#16-estructura-final)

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

# Validación de datos con DTOs
npm install class-validator class-transformer
```

| Paquete | Para qué sirve |
|---|---|
| `@nestjs/typeorm` | Integra TypeORM con NestJS |
| `typeorm` | ORM: convierte clases en tablas y hace las consultas |
| `pg` | Driver para conectarse a PostgreSQL |
| `@nestjs/swagger` | Genera la documentación interactiva en `/api` |
| `class-validator` | Decoradores de validación (`@IsEmail`, `@MinLength`, …) |
| `class-transformer` | Convierte el JSON recibido en una instancia del DTO para poder validarlo |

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

## 9. Crear los DTOs (validación)

Un **DTO** (*Data Transfer Object*) es una clase que describe **qué datos acepta** un endpoint y **qué reglas deben cumplir**. Con DTOs:

- Si falta un campo o tiene un formato incorrecto, Nest responde **400 Bad Request** sin llegar a tocar la base de datos.
- Los campos que no están en el DTO (por ejemplo `id` o `admin`) se descartan, así nadie puede colarlos.
- Swagger muestra automáticamente qué campos espera cada endpoint.

Crea la carpeta `src/usuario/dto/` con dos archivos.

### DTO para crear: `src/usuario/dto/create-usuario.dto.ts`

```ts
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class CreateUsuarioDto {
  @ApiProperty()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MinLength(3)
  @MaxLength(30)
  nombre: string;

  @ApiProperty()
  @IsEmail()
  correo: string;

  @ApiProperty()
  @IsNotEmpty()
  clave: string;
}
```

| Decorador | Regla |
|---|---|
| `@IsNotEmpty()` | El campo es obligatorio (acepta un mensaje propio) |
| `@MinLength(3)` / `@MaxLength(30)` | Largo mínimo / máximo del texto |
| `@IsEmail()` | Debe ser un correo válido |
| `@ApiProperty()` | Hace que el campo aparezca en Swagger |

### DTO para modificar: `src/usuario/dto/update-usuario.dto.ts`

```ts
import { PartialType } from '@nestjs/swagger';
import { CreateUsuarioDto } from './create-usuario.dto.js';

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}
```

`PartialType` copia las reglas de `CreateUsuarioDto` pero vuelve **opcionales** todos los campos. Así, al modificar se puede enviar solo `{ "nombre": "..." }`, y si se envía `correo` igual debe ser un correo válido.

> Importa `PartialType` desde `@nestjs/swagger` (no desde `@nestjs/mapped-types`) para que Swagger también muestre los campos del DTO de modificar.

Los DTOs solo validan si activas el `ValidationPipe`; eso se hace en el paso 12.

---

## 10. Escribir el servicio

El **servicio** contiene la lógica y habla con la base de datos a través del **repositorio** (`Repository<Usuario>`). Recibe los DTOs como tipo de los datos.

`src/usuario/usuario.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';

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
  async guardar(datos: CreateUsuarioDto) {
    const user = this.userRepo.create(datos);
    return await this.userRepo.save(user);
  }

  // GET /usuario/:id
  mostrar(id: number) {
    return this.userRepo.findOne({ where: { id } });
  }

  // PUT /usuario/:id
  async modificar(id: number, datos: UpdateUsuarioDto) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    await this.userRepo.update(id, datos);
    return this.mostrar(id);              // devuelve el usuario ya actualizado
  }

  // DELETE /usuario/:id
  async eliminar(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    await this.userRepo.delete(id);
    return { mensaje: 'Usuario eliminado correctamente', usuario: user };
  }
}
```

| Método del repositorio | Qué hace |
|---|---|
| `find()` | Devuelve todos los registros |
| `findOne({ where })` | Busca un registro (`null` si no existe) |
| `create(datos)` | Crea una instancia de la entidad (no guarda) |
| `save(entidad)` | Inserta o actualiza en la BD |
| `update(id, datos)` | Actualiza solo los campos enviados |
| `delete(id)` | Borra por id |

`NotFoundException` hace que Nest responda con **404** cuando el usuario no existe. Por eso `modificar` y `eliminar` primero buscan el usuario.

---

## 11. Escribir el controlador

El **controlador** define las rutas HTTP y llama al servicio. El tipo del `@Body()` es el DTO: con eso Nest sabe qué reglas aplicar.

`src/usuario/usuario.controller.ts`:

```ts
import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe } from '@nestjs/common';
import { UsuarioService } from './usuario.service.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';

@Controller()
export class UsuarioController {
  constructor(private userService: UsuarioService) {}

  @Get('/usuario')
  funListado() {
    return this.userService.listar();
  }

  @Post('/usuario')
  funGuardar(@Body() datos: CreateUsuarioDto) {
    return this.userService.guardar(datos);
  }

  @Get('/usuario/:id')
  funMostrar(@Param('id', ParseIntPipe) id: number) {
    return this.userService.mostrar(id);
  }

  @Put('/usuario/:id')
  funModificar(@Param('id', ParseIntPipe) id: number, @Body() datos: UpdateUsuarioDto) {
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

## 12. Configurar `main.ts`: validación global y Swagger

En `src/main.ts`:

1. Se activa el **`ValidationPipe`** para todos los endpoints, para que los DTOs validen.
2. Se configura **Swagger** en `/api`, solo fuera de producción.

```ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const esProduccion = process.env.NODE_ENV === 'production';

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,                          // siempre: borra campos de más
      forbidNonWhitelisted: !esProduccion,      // solo en desarrollo: avisa con 400
    }),
  );

  if (!esProduccion) {                          // Swagger solo en desarrollo
    const config = new DocumentBuilder()
      .setTitle('API Usuarios')
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

| Opción | Qué hace |
|---|---|
| `whitelist: true` | Elimina del body los campos que no están en el DTO (por ejemplo `id`, `admin`) |
| `forbidNonWhitelisted: true` | En lugar de eliminarlos en silencio, responde **400** diciendo qué campo sobra |

La variable `NODE_ENV` decide el comportamiento:

| | Desarrollo (`NODE_ENV` no es `production`) | Producción (`NODE_ENV=production`) |
|---|---|---|
| Campos de más en el body | **400** con el nombre del campo | Se descartan en silencio |
| Swagger en `/api` | ✅ Disponible | ❌ Desactivado |

---

## 13. Ejecutar el proyecto

```bash
# modo desarrollo (se reinicia solo al guardar cambios)
npm run start:dev
```

Si todo está bien verás en la consola algo como `Nest application successfully started`, y la tabla `usuarios` se habrá creado en `bd_crud_usuarios`.

- API: <http://localhost:3000/usuario>
- Swagger: <http://localhost:3000/api>

Otros comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run start` | Arranca sin recarga automática |
| `npm run build` | Compila a la carpeta `dist/` |
| `npm run start:prod` | Ejecuta la versión compilada (define `NODE_ENV=production` para el modo producción) |
| `npm test` | Ejecuta las pruebas unitarias |

---

## 14. Probar los endpoints

| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| `GET` | `/usuario` | — | Lista de usuarios |
| `POST` | `/usuario` | `{ "nombre", "correo", "clave" }` (todos obligatorios) | Usuario creado · **400** si no cumple el DTO |
| `GET` | `/usuario/:id` | — | Un usuario · **400** si el id no es número |
| `PUT` | `/usuario/:id` | Solo los campos a cambiar | Usuario actualizado · **404** si no existe · **400** si no cumple el DTO |
| `DELETE` | `/usuario/:id` | — | `{ "mensaje": "Usuario eliminado correctamente", "usuario": {...} }` · **404** si no existe |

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
PUT http://127.0.0.1:3000/usuario/3
Content-Type: application/json

{
  "nombre": "Cisco Marenco"
}

### Eliminar
DELETE http://127.0.0.1:3000/usuario/3
```

### Probar los errores de validación

El mismo archivo trae dos peticiones que **deben fallar**:

```http
### id que no es número → 400 (ParseIntPipe)
GET http://localhost:3000/usuario/abc

### campos que no están en el DTO → 400 en desarrollo
POST http://127.0.0.1:3000/usuario
Content-Type: application/json

{ "nombre": "Ana", "correo": "ana@gmail.com", "clave": "123", "id": 999, "admin": true }
```

La segunda responde algo así:

```json
{
  "message": [
    "property id should not exist",
    "property admin should not exist"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

En producción esa misma petición crea a Ana e **ignora** `id` y `admin`.

Otros casos que puedes probar: un `correo` sin `@`, o un `nombre` de menos de 3 letras.

### Con Swagger

Entra a <http://localhost:3000/api>, abre un endpoint, pulsa **Try it out** y luego **Execute**. Gracias a `@ApiProperty()`, el ejemplo del body ya muestra los campos del DTO.

---

## 15. Pruebas unitarias

El proyecto usa **Vitest**. Las pruebas van junto al código con el nombre `*.spec.ts`. Por ejemplo, [src/usuario/usuario.service.spec.ts](src/usuario/usuario.service.spec.ts) prueba `modificar` y `eliminar`, tanto el caso normal como el 404. Usa un repositorio simulado con `vi.fn()`, así que no necesita la base de datos.

```bash
npm test
```

---

## 16. Estructura final

```
crud-api-pg/
├── docs/
│   └── usuario.rest                # peticiones de prueba (REST Client)
├── src/
│   ├── usuario/
│   │   ├── dto/
│   │   │   ├── create-usuario.dto.ts   # reglas para crear
│   │   │   └── update-usuario.dto.ts   # reglas para modificar (campos opcionales)
│   │   ├── entities/
│   │   │   └── usuario.entity.ts   # tabla "usuarios"
│   │   ├── usuario.controller.ts   # rutas HTTP
│   │   ├── usuario.module.ts       # módulo + TypeOrmModule.forFeature
│   │   ├── usuario.service.ts      # lógica CRUD
│   │   └── usuario.service.spec.ts # pruebas unitarias
│   ├── app.module.ts               # conexión a PostgreSQL
│   └── main.ts                     # arranque + ValidationPipe + Swagger
├── test/                           # pruebas e2e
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
| `400` con `property X should not exist` | Enviaste un campo que no está en el DTO (`forbidNonWhitelisted`). |
| `400` con `correo must be an email` u otro mensaje de regla | El body no cumple las reglas del DTO. |
| Los DTOs no validan nada | Falta `app.useGlobalPipes(new ValidationPipe(...))` en `main.ts`, o no instalaste `class-validator` y `class-transformer`. |
| `/api` responde 404 | Estás en producción (`NODE_ENV=production`): Swagger está desactivado. |
| `400 Bad Request` en `/usuario/abc` | El `id` de la URL no es un número. |
