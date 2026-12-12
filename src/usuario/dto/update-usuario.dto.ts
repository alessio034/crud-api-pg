import { PartialType } from '@nestjs/swagger';   // o desde '@nestjs/mapped-types'
import { CreateUsuarioDto } from './create-usuario.dto.js';

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}