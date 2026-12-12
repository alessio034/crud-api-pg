import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { UsuarioService } from './usuario.service.js';

describe('UsuarioService', () => {
  let repo: any;
  let service: UsuarioService;

  beforeEach(() => {
    repo = {
      findOne: vi.fn(),
      merge: vi.fn((obj, cambios) => Object.assign(obj, cambios)),
      save: vi.fn(async (obj) => obj),
      delete: vi.fn(),
    };
    service = new UsuarioService(repo);
  });

  it('modificar actualiza el usuario sin cambiar el id', async () => {
    repo.findOne.mockResolvedValue({ id: 1, nombre: 'Ana', correo: 'a@a.com', clave: 'x' });
    const res = await service.modificar(1, { id: 99, nombre: 'Ana María' });
    expect(res).toEqual({ id: 1, nombre: 'Ana María', correo: 'a@a.com', clave: 'x' });
    expect(repo.save).toHaveBeenCalled();
  });

  it('modificar lanza 404 si no existe', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.modificar(5, { nombre: 'X' })).rejects.toThrow(NotFoundException);
  });

  it('eliminar borra el usuario', async () => {
    repo.delete.mockResolvedValue({ affected: 1 });
    await expect(service.eliminar(1)).resolves.toEqual({ mensaje: 'Usuario 1 eliminado' });
    expect(repo.delete).toHaveBeenCalledWith(1);
  });

  it('eliminar lanza 404 si no existe', async () => {
    repo.delete.mockResolvedValue({ affected: 0 });
    await expect(service.eliminar(5)).rejects.toThrow(NotFoundException);
  });
});
