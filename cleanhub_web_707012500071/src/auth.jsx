import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { apiRequest } from './api/client'
import { ErrorBox } from './ui'

export const authPath = '/auth'
const storageKey = 'cleanhub.707012500071.token'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(storageKey))
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(token))
  const [sessionError, setSessionError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const clear = useCallback(() => {
    localStorage.removeItem(storageKey)
    setToken(null)
    setUser(null)
    setSessionError(null)
    setChecking(false)
  }, [])

  useEffect(() => {
    if (!token || user) return
    const controller = new AbortController()
    apiRequest(authPath + '/me', { token, signal: controller.signal })
      .then(setUser)
      .catch((error) => {
        if (error.name === 'AbortError') return
        if (error.status === 401) clear()
        else setSessionError(error)
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false)
      })
    return () => controller.abort()
  }, [token, user, attempt, clear])

  async function login(body) {
    const data = await apiRequest(authPath + '/login', { method: 'POST', body })
    localStorage.setItem(storageKey, data.access_token)
    setToken(data.access_token)
    setUser(data.user)
    setSessionError(null)
    setChecking(false)
  }

  async function logout() {
    try {
      await apiRequest(authPath + '/logout', { method: 'POST', token })
    } catch (error) {
      if (error.status !== 401) throw error
    }
    clear()
  }

  function retry() {
    setSessionError(null)
    setChecking(true)
    setAttempt((current) => current + 1)
  }

  return <AuthContext.Provider value={{ token, user, checking, sessionError, retry, login, logout }}>
    {children}
  </AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

export function ProtectedRoute({ children }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.checking) return <p role="status">Memeriksa sesi…</p>
  if (auth.sessionError) return <><ErrorBox error={auth.sessionError} /><button onClick={auth.retry}>Coba lagi</button></>
  if (!auth.user) return <Navigate to="/login" replace state={{ next: location.pathname }} />
  return children
}
