import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { auth } from '@/services/auth.service'
import { useMockAuth } from '@/config'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    auth.current().then(setUser).finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (creds) => setUser(await auth.signIn(creds)), [])
  const logout = useCallback(async () => { await auth.signOut(); setUser(null) }, [])

  const value = {
    user,
    loading,
    isMock: useMockAuth,
    isAuthenticated: !!user,
    role: user?.role,
    login,
    logout,
    register: auth.signUp,
    confirm: auth.confirm,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
