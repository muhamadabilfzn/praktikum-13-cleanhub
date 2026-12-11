import {
  Dependencies,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Category, Report } from './entities';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { extname, resolve } from 'node:path';
const fail = (key, message) => {
  throw new UnprocessableEntityException({
    message,
    errors: { [key]: [message] },
  });
};
const dir = 'uploads/foto';
const base = () => process.env.APP_URL + '/api';
@Injectable()
@Dependencies(getRepositoryToken(Category), getRepositoryToken(Report))
export class ReportsService {
  constructor(parents, items) {
    this.parents = parents;
    this.items = items;
  }
  async one(repo, id) {
    if (!/^[1-9]\d*$/.test(id)) throw new NotFoundException('ID tidak valid');
    const row = await repo.findOne({
      where: { id: Number(id) },
      ...(repo === this.items ? { relations: { parent: true } } : {}),
    });
    if (!row) throw new NotFoundException('Data tidak ditemukan');
    return row;
  }
  async save(repo, row, file) {
    let old;
    if (file) {
      const ext = extname(file.originalname).toLowerCase();
      const valid =
        ext === '.png'
          ? file.buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
          : ['.jpeg', '.jpg'].includes(ext) &&
            file.buffer.subarray(0, 3).toString('hex') === 'ffd8ff';
      if (!valid || file.size > 2097152)
        fail('foto', 'Gunakan JPG, JPEG atau PNG hingga 2 MB.');
      mkdirSync(dir, { recursive: true });
      old = row.foto;
      row.foto = dir + '/' + crypto.randomUUID() + ext;
      writeFileSync(row.foto, file.buffer);
    }
    try {
      await repo.save(row);
    } catch (e) {
      if (file) rmSync(row.foto, { force: true });
      if (e.driverError?.errno === 1062)
        throw new ConflictException('Data sudah terdaftar');
      throw e;
    }
    if (old) rmSync(old, { force: true });
    return row;
  }
  async remove(repo, row) {
    try {
      await repo.remove(row);
    } catch (e) {
      if (e.driverError?.errno === 1451)
        throw new ConflictException('Data masih digunakan');
      throw e;
    }
    if (row.foto) rmSync(row.foto, { force: true });
    return { message: 'Data berhasil dihapus' };
  }
  async image(id, res, key) {
    const row = await this.one(this.items, id);
    if (!row.foto || key !== row.foto.split("/").pop() || !existsSync(row.foto))
      throw new NotFoundException('Gambar tidak ditemukan');
    res.set('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolve(row.foto));
  }
  async owned(id, user) {
    const row = await this.one(this.items, id);
    if (row.user_id !== user.sub && user.role !== 'admin')
      throw new ForbiddenException('Data milik pengguna lain');
    return row;
  }

  async onModuleInit() {
    if (!(await this.parents.count()))
      await this.parents.save([
        { nama: 'Organik', deskripsi: 'Sisa makanan dan daun' },
        { nama: 'Anorganik', deskripsi: 'Plastik, logam dan kaca' },
      ]);
  }
  admin(u) {
    if (u.role !== 'admin') throw new ForbiddenException('Khusus admin');
  }
  async list(repo, page, user) {
    const current_page = Math.max(1, parseInt(page, 10) || 1);
    const [rows, total] = await repo.findAndCount({
      where:
        repo === this.items && user.role !== 'admin'
          ? { user_id: user.sub }
          : {},
      relations: repo === this.items ? { parent: true } : {},
      order: { id: 'DESC' },
      skip: (current_page - 1) * 20,
      take: 20,
    });
    return {
      data: repo === this.items ? rows.map((r) => this.view(r)) : rows,
      total,
      current_page,
      last_page: Math.max(1, Math.ceil(total / 20)),
    };
  }
  view({ parent, foto, ...row }) {
    return {
      ...row,
      category: parent,
      photos: foto
        ? [
            {
              id: row.id,
              url:
                base() +
                '/reports/' +
                row.id +
                '/foto?key=' + foto.split('/').pop(),
            },
          ]
        : [],
    };
  }
  async stats() {
    const total = await this.items.count(),
      selesai = await this.items.countBy({ status: 'selesai' });
    return { total, selesai, aktif: total - selesai };
  }
  async writeParent(id, data, user) {
    this.admin(user);
    const row = id ? await this.one(this.parents, id) : this.parents.create();
    delete data._method;
    // PATCH hanya mengubah kolom yang dikirim oleh klien.
    for (const key of Object.keys(data))
      if (data[key] === undefined) delete data[key];
    return this.save(this.parents, Object.assign(row, data));
  }
  async writeItem(id, data, user, file) {
    const row = id
      ? await this.owned(id, user)
      : this.items.create({ user_id: user.sub });
    if (
      (!id && user.role !== 'masyarakat') ||
      (id && row.status !== 'diajukan' && user.role !== 'admin')
    )
      throw new ForbiddenException();
    delete data._method;
    // PATCH hanya mengubah kolom yang dikirim oleh klien.
    for (const key of Object.keys(data))
      if (data[key] === undefined) delete data[key];
    delete row.parent;
    Object.assign(row, data);
    if (!(await this.parents.existsBy({ id: row.category_id })))
      fail('category_id', 'Kategori tidak ditemukan');
    await this.save(this.items, row, file);
    return this.view(await this.one(this.items, row.id));
  }
  async deleteItem(id, user) {
    const row = await this.owned(id, user);
    if (row.status !== 'diajukan' && user.role !== 'admin')
      throw new ForbiddenException();
    return this.remove(this.items, row);
  }
}
