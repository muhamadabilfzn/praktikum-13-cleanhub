import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Report } from '../reports/entities';
@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id;
  @Column({ type: 'varchar', length: 100 }) name;
  @Column({ type: 'varchar', length: 150, unique: true }) email;
  @Column({ type: 'varchar', length: 255 }) password;
  @Column({ type: 'varchar', length: 50, unique: true }) username;
  @Column({ type: 'varchar', default: 'masyarakat' }) role;
  @OneToMany(() => Report, (row) => row.user) items;
}
