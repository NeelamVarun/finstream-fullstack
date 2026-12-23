
import { createContext, useContext, useMemo, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = sessionStorage.getItem('finstream_user')
    return raw ? JSON.parse(raw) : null
  })

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })

    sessionStorage.setItem('finstream_token', data.token)

    const next = {
      userId: data.userId,
      email: data.email,
      fullName: data.fullName,
      role: data.role
    }

    sessionStorage.setItem('finstream_user', JSON.stringify(next))
    setUser(next)
    return next
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload)

    sessionStorage.setItem('finstream_token', data.token)

    const next = {
      userId: data.userId,
      email: data.email,
      fullName: data.fullName,
      role: data.role
    }

    sessionStorage.setItem('finstream_user', JSON.stringify(next))
    setUser(next)
    return next
  }

  function logout() {
    sessionStorage.removeItem('finstream_token')
    sessionStorage.removeItem('finstream_user')
    setUser(null)
  }

  const value = useMemo(
    () => ({ user, login, register, logout }),
    [user]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
