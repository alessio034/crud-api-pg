import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';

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

async modificar(id: number, datos: UpdateUsuarioDto) {
  const user = await this.userRepo.findOne({ where: { id } });
  if (!user) {
    throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
  }
  await this.userRepo.update(id, datos);
  return this.mostrar(id);        // devuelve el usuario ya modificado
}
async eliminar(id: number) {
    const resultado = await this.userRepo.delete(id);
    if (!resultado.affected) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return { mensaje: `Usuario ${id} eliminado` };
  }
}