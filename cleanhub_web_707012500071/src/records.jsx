import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { apiRequest } from './api/client'
import { useAuth } from './auth'
import { ErrorBox, FileInput, Heading, LoadState, useLoad } from './ui'

export const categories = { route: '/kategori', endpoint: '/categories', label: 'Kategori Sampah' }
export const reports = { route: '/laporan', endpoint: '/reports', label: 'Laporan Sampah' }

function canCreate(section, user) {
  return user.role === (section === categories ? 'admin' : 'masyarakat')
}

function canChange(section, item, user) {
  if (user.role === 'admin') return true
  return section === reports && user.role === 'masyarakat' && item.status === 'diajukan'
}

function titleFor(section, item) {
  return section === categories ? item.nama : `Laporan #${item.id}`
}

export function Records({ section }) {
  const [search] = useSearchParams()
  const page = Math.max(1, Number.parseInt(search.get('page'), 10) || 1)
  const { state: navigation } = useLocation()
  const { token, user } = useAuth()
  const state = useLoad((signal) => apiRequest(`${section.endpoint}?page=${page}`, { token, signal }), [token, section, page])

  return <>
    <Heading title={section.label}>
      {canCreate(section, user) && <Link className="button" to={section.route + '/tambah'}>Tambah {section === categories ? 'kategori' : 'laporan'}</Link>}
    </Heading>
    {navigation?.notice && <p className="notice" role="status">{navigation.notice}</p>}
    <LoadState state={state}>{(result) => <>
      {result.data.length ? <div className="stack">{result.data.map((item) => <article className="panel" key={item.id}>
        <h2><Link to={`${section.route}/${item.id}`}>{titleFor(section, item)}</Link></h2>
        <p className="muted mt-1">{section === categories ? item.deskripsi : `${item.category?.nama ?? ''} · ${item.status}`}</p>
        {section === reports && <p className="mt-2">{item.deskripsi}</p>}
      </article>)}</div> : <p className="panel">Belum ada data di halaman ini.</p>}
      {result.last_page > 1 && <nav className="actions mt-4" aria-label="Halaman data">
        {page > 1 && <Link to={`?page=${page - 1}`}>Sebelumnya</Link>}
        <span>Halaman {result.current_page} dari {result.last_page}</span>
        {page < result.last_page && <Link to={`?page=${page + 1}`}>Berikutnya</Link>}
      </nav>}
    </>}</LoadState>
  </>
}

export function RecordDetail({ section }) {
  const { id } = useParams()
  const { token, user } = useAuth()
  const { state: navigation } = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const state = useLoad((signal) => apiRequest(`${section.endpoint}/${id}`, { token, signal }), [id, token, section])

  async function remove() {
    if (!window.confirm('Hapus data ini?')) return
    setBusy(true)
    setError(null)
    try {
      await apiRequest(`${section.endpoint}/${id}`, { token, method: 'DELETE' })
      navigate(section.route, { replace: true, state: { notice: 'Data berhasil dihapus.' } })
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return <LoadState state={state}>{(item) => <>
    <Heading title={titleFor(section, item)}>
      <Link className="button secondary" to={section.route}>Kembali</Link>
      {canChange(section, item, user) && <>
        <Link className="button" to={`${section.route}/${id}/ubah`}>Ubah</Link>
        <button className="danger" disabled={busy} onClick={remove}>Hapus</button>
      </>}
    </Heading>
    {navigation?.notice && <p className="notice" role="status">{navigation.notice}</p>}
    <ErrorBox error={error} />
    <section className="panel form-panel stack">
      <dl className="details">
        {section === reports && <>
          <dt>Kategori</dt><dd><Link to={`/kategori/${item.category_id}`}>{item.category.nama}</Link></dd>
          <dt>Alamat</dt><dd>{item.alamat_detail}</dd>
          <dt>Status</dt><dd>{item.status}</dd>
        </>}
        <dt>Deskripsi</dt><dd>{item.deskripsi || '—'}</dd>
      </dl>
      {item.photos?.length > 0 && <div className="photo-grid">
        {item.photos.map(({ id, url }, index) => <img key={id} src={url} alt={`Foto laporan ${index + 1}`} />)}
      </div>}
    </section>
  </>}</LoadState>
}

export function RecordForm({ section }) {
  const { id } = useParams()
  const { token, user } = useAuth()
  const state = useLoad(async (signal) => {
    const [item, available] = await Promise.all([
      id ? apiRequest(`${section.endpoint}/${id}`, { token, signal }) : {},
      section === reports ? apiRequest(categories.endpoint, { token, signal }) : { data: [] },
    ])
    return { item, options: available.data }
  }, [id, token, section])

  return <LoadState state={state}>{({ item, options }) => (id ? canChange(section, item, user) : canCreate(section, user))
    ? <Fields key={id || 'new'} {...{ section, item, options, id, token }} />
    : <p className="alert" role="alert">Anda tidak memiliki izin untuk tindakan ini.</p>}</LoadState>
}

function Fields({ section, item, options, id, token }) {
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const isReport = section === reports

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    let method = id ? 'PATCH' : 'POST'
    if (file && id) {
      form.set('_method', 'PATCH')
      method = 'POST'
    }
    if (!file) form.delete('foto')
    setBusy(true)
    setError(null)
    try {
      const saved = await apiRequest(id ? `${section.endpoint}/${id}` : section.endpoint, {
        token, method, body: file ? form : Object.fromEntries(form),
      })
      navigate(`${section.route}/${saved.id}`, { state: { notice: 'Data berhasil disimpan.' } })
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return <section className="panel form-panel">
    <Heading title={`${id ? 'Ubah' : 'Tambah'} ${isReport ? 'laporan' : 'kategori'}`} />
    <ErrorBox error={error} />
    {isReport && !options.length ? <p>Belum ada kategori. Hubungi admin untuk menambahkan kategori.</p> : <form onSubmit={submit}>
      {isReport ? <>
        <label>Kategori<select name="category_id" defaultValue={item.category_id ?? ''} required>
          <option value="" disabled>Pilih kategori</option>
          {options.map(({ id, nama }) => <option key={id} value={id}>{nama}</option>)}
        </select></label>
        <label>Alamat lokasi<input name="alamat_detail" maxLength={500} defaultValue={item.alamat_detail} required /></label>
      </> : <label>Nama kategori<input name="nama" maxLength={50} defaultValue={item.nama} required /></label>}
      <label>Deskripsi<textarea name="deskripsi" maxLength={500} defaultValue={item.deskripsi ?? ''} required={isReport} rows={4} /></label>
      {isReport && <FileInput name="foto" label="Foto laporan (JPG, JPEG, PNG, maks. 2 MB)" accept=".jpg,.jpeg,.png" file={file} onFile={setFile} preview />}
      <div className="actions"><button disabled={busy}>Simpan</button><Link to={id ? `${section.route}/${id}` : section.route}>Batal</Link></div>
    </form>}
  </section>
}
