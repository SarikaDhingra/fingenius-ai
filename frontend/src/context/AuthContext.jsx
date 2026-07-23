import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('fingenius_token')
    const cachedUser = localStorage.getItem('fingenius_user')
    if (token && cachedUser) {
      setUser(JSON.parse(cachedUser))
      api.me()
        .then((res) => {
          setUser(res.data)
          localStorage.setItem('fingenius_user', JSON.stringify(res.data))
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const persistSession = (data) => {
    localStorage.setItem('fingenius_token', data.access_token)
    localStorage.setItem('fingenius_user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const login = useCallback(async (email, password) => {
    const res = await api.login(email, password)
    persistSession(res.data)
    return res.data.user
  }, [])

  const signup = useCallback(async (fullName, email, password) => {
    const res = await api.signup({ full_name: fullName, email, password })
    persistSession(res.data)
    return res.data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('fingenius_token')
    localStorage.removeItem('fingenius_user')
    setUser(null)
    window.location.href = '/login'
  }, [])

  const updateUser = useCallback((updated) => {
    setUser(updated)
    localStorage.setItem('fingenius_user', JSON.stringify(updated))
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
