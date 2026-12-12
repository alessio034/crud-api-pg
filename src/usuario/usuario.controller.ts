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