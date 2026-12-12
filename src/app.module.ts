import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsuarioModule } from './usuario/usuario.module.js';
import { Usuario } from './usuario/entities/usuario.entity.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({            // ← antes de UsuarioModule
      type: 'postgres',                   // 'postgres' si usas Postgres
      host: 'localhost',
      port: 5432,                      // Postgres: 5432
      username: 'postgres',                // Postgres: 'postgres'
      password: '',                    // la tuya
      database: 'bd_crud_usuarios',
      entities: [Usuario],
      synchronize: true,               // crea/actualiza las tablas solo (ver nota)
    }),
    UsuarioModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}