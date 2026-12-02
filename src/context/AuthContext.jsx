import { createContext, useContext, useState, useEffect } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '../firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [logged, setLogged]   = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      setLogged(!!user)
      setLoading(false)
    })
    return unsub
  }, [])

  const login = async (email, pass) => {
    try {
      await signInWithEmailAndPassword(auth, email, pass)
      return true
    } catch {
      return false
    }
  }

  const logout = () => signOut(auth)

  return (
    <AuthContext.Provider value={{ logged, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
