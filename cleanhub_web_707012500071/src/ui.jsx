import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { apiRequest } from './api/client'
import { authPath, useAuth } from './auth'

export function ErrorBox({ error }) {
  if (!error) return null
  const messages = Object.values(error.fields || {}).flat()
  return <div className="alert" role="alert">
    <strong>{error.status ? `HTTP ${error.status} · ` : ''}{error.message}</strong>
    {messages.length > 0 && <ul className="mt-2 list-disc pl-5">{[...new Set(messages)].map((message) => <li key={message}>{message}</li>)}</ul>}
  </div>
}

export function Heading({ title, children }) {
  return <div className="heading"><h1>{title}</h1>{children && <div className="actions">{children}</div>}</div>
}

export function Shell({ brand, links, children }) {
  const { user, logout, checking } = useAuth()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  async function signOut() {
    setBusy(true)
    setError(null)
    try {
      await logout()
      window.location.replace('/login?keluar=1')
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <header className="navbar-ch"><div className="site-nav">
      <Link className="brand" to="/"><span aria-hidden="true">♻ </span>{brand}</Link>
      <nav aria-label="Navigasi utama">
        {links.filter(({ privatePage }) => !privatePage || user).map(({ to, label }) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
      </nav>
      <div className="actions">
        {user ? <><span>{user.name}</span><button className="secondary" disabled={busy} onClick={signOut}>Keluar</button></>
          : !checking && <><Link to="/register">Daftar</Link><Link className="button" to="/login">Masuk</Link></>}
      </div>
    </div></header>
    <main><ErrorBox error={error} />{children}</main>
  </>
}

export function AuthForm({ register = false, home = '/' }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = location.state?.notice || (location.search === '?keluar=1' && 'Anda berhasil keluar.')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError(null)
    try {
      if (register) {
        await apiRequest(authPath + '/register', { method: 'POST', body })
        navigate('/login', { state: { notice: 'Pendaftaran berhasil. Silakan masuk.' } })
      } else {
        await auth.login(body)
        navigate(location.state?.next || home, { replace: true })
      }
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return <section className="panel auth-panel auth-card">
    <Heading title={register ? 'Daftar akun' : 'Masuk'} />
    {notice && <p className="notice" role="status">{notice}</p>}
    <ErrorBox error={error} />
    <form onSubmit={submit}>
      {register && <label>Nama<input name="name" autoComplete="name" required /></label>}
      {register && <label>Username<input name="username" autoComplete="username" required /></label>}
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Kata sandi<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {register && <label>Ulangi kata sandi<input type="password" name="password_confirmation" autoComplete="new-password" required /></label>}
      <button disabled={busy}>{busy ? 'Memproses…' : register ? 'Daftar' : 'Masuk'}</button>
    </form>
    <p className="mt-5">{register ? <Link to="/login">Sudah punya akun? Masuk</Link> : <Link to="/register">Belum punya akun? Daftar</Link>}</p>
  </section>
}

export function useLoad(loader, dependencies) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState({ data: null, error: null, loading: true })
    Promise.resolve(loader(controller.signal)).then((data) => {
      if (!controller.signal.aborted) setState({ data, error: null, loading: false })
    }).catch((error) => {
      if (!controller.signal.aborted) setState({ data: null, error, loading: false })
    })
    return () => controller.abort()
  }, [...dependencies, revision])
  return { ...state, reload: () => setRevision((value) => value + 1) }
}

export function LoadState({ state, children }) {
  if (state.loading) return <p role="status">Memuat data…</p>
  if (state.error) return <><ErrorBox error={state.error} /><button className="secondary" onClick={state.reload}>Coba lagi</button></>
  return children(state.data)
}

export function FileInput({ name, label, accept, file, onFile, preview }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!file || !preview || !file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      setUrl(null)
      return
    }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file, preview])

  return <>
    <label>{label}<input type="file" name={name} accept={accept} onChange={(event) => onFile(event.target.files[0] ?? null)} /></label>
    {url && <img className="preview" src={url} alt="Pratinjau foto laporan" />}
  </>
}
