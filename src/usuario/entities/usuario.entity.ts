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