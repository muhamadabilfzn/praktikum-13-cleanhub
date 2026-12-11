import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
class RecordBase {
  @PrimaryGeneratedColumn() id;
  @CreateDateColumn() created_at;
  @UpdateDateColumn() updated_at;
}
@Entity('categories')
export class Category extends RecordBase {
  @OneToMany(() => Report, (row) => row.parent) items;
  @Column({ type: 'varchar', length: 50, unique: true }) nama;
  @Column({ type: 'varchar', length: 500, nullable: true }) deskripsi;
}
@Entity('reports')
export class Report extends RecordBase {
  @Column({ type: 'int' }) user_id;
  @Column({ type: 'int' }) category_id;
  @ManyToOne(() => User, (u) => u.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user;
  @ManyToOne(() => Category, (p) => p.items, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  parent;
  @Column({ type: 'varchar', length: 500 }) alamat_detail;
  @Column({ type: 'varchar', length: 500 }) deskripsi;
  @Column({ type: 'varchar', default: 'diajukan' }) status;
  @Column({ type: 'varchar', nullable: true }) foto;
}
