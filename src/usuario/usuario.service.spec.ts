import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { UsuarioService } from './usuario.service.js';

describe('UsuarioService', () => {
  let repo: any;
  let service: UsuarioService;
  const ana = { id: 1, nombre: 'Ana', correo: 'a@a.com', clave: 'x' };

  beforeEach(() => {
    repo = {
      findOne: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    service = new UsuarioService(repo);
  });

  it('modificar actualiza y devuelve el usuario', async () => {
    const actualizado = { ...ana, nombre: 'Ana María' };
    repo.findOne.mockResolvedValueOnce(ana).mockResolvedValueOnce(actualizado);
    const res = await service.modificar(1, { nombre: 'Ana María' });
    expect(repo.update).toHaveBeenCalledWith(1, { nombre: 'Ana María' });
    expect(res).toEqual(actualizado);
  });

  it('modificar lanza 404 si no existe', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.modificar(5, { nombre: 'X' })).rejects.toThrow(NotFoundException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('eliminar borra el usuario y lo devuelve', async () => {
    repo.findOne.mockResolvedValue(ana);
    await expect(service.eliminar(1)).resolves.toEqual({
      mensaje: 'Usuario eliminado correctamente',
      usuario: ana,
    });
    expect(repo.delete).toHaveBeenCalledWith(1);
  });

  it('eliminar lanza 404 si no existe', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.eliminar(5)).rejects.toThrow(NotFoundException);
    expect(repo.delete).not.toHaveBeenCalled();
  });
});
