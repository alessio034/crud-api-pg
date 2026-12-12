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

  listar() {
    return this.userRepo.find();
  }

  async guardar(datos: any) {
    const user = this.userRepo.create(datos);   // "normaliza" los datos
    return await this.userRepo.save(user);      // guarda
  }

  mostrar(id: number) {
    return this.userRepo.findOne({ where: { id } });
  }

  async modificar(id: number, datos: any) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    // No permitir cambiar el id desde el body
    const { id: _ignorado, ...cambios } = datos ?? {};
    this.userRepo.merge(user, cambios);           // aplica los cambios al registro
    return await this.userRepo.save(user);        // guarda y devuelve el usuario actualizado
  }

  async eliminar(id: number) {
    const resultado = await this.userRepo.delete(id);
    if (!resultado.affected) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return { mensaje: `Usuario ${id} eliminado` };
  }
}