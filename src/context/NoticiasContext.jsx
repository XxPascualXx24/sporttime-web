import { createContext, useContext, useState, useEffect, useMemo } from 'react'
import {
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, query, where, arrayUnion, arrayRemove,
} from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from './AuthContext'

const NoticiasContext = createContext(null)

// newest day first; within a day, social posts by time, then the written news
const porFecha = (a, b) => (b.date ?? '').localeCompare(a.date ?? '') || (b.publicado ?? '').localeCompare(a.publicado ?? '')

export function NoticiasProvider({ children }) {
  const { logged, loading: authLoading } = useAuth()
  const [noticias, setNoticias] = useState([])
  const [loading, setLoading] = useState(true)
  // Instagram/Facebook posts, read by /api/redes (see api/_redes.js)
  const [redes, setRedes] = useState({ cargando: true, conectado: false, posts: [], errores: [] })
  const [ocultas, setOcultas] = useState([])

  useEffect(() => {
    if (authLoading) return
    // Firestore rules only let visitors read published news, and reject any
    // query that could return a draft — so visitors must filter by status.
    const ref = logged
      ? collection(db, 'noticias')
      : query(collection(db, 'noticias'), where('status', '==', 'published'))
    const unsub = onSnapshot(ref, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => new Date(b.date) - new Date(a.date))
      setNoticias(list)
      setLoading(false)
    })
    return unsub
  }, [logged, authLoading])

  useEffect(() => {
    let vivo = true
    fetch('/api/redes')
      .then(r => r.json())
      .then(d => { if (vivo) setRedes({ cargando: false, conectado: !!d.conectado, pagina: d.pagina, caduca: d.caduca ?? null, posts: d.posts ?? [], errores: d.errores ?? [] }) })
      .catch(() => { if (vivo) setRedes({ cargando: false, conectado: false, posts: [], errores: [] }) })
    const unsub = onSnapshot(doc(db, 'config', 'redes'),
      snap => setOcultas(snap.data()?.ocultas ?? []),
      () => setOcultas([]))
    return () => { vivo = false; unsub() }
  }, [])

  // Everything a visitor sees: published news + social posts not hidden in the admin
  const publicadas = useMemo(() => {
    const oculta = new Set(ocultas)
    return [
      ...noticias.filter(n => n.status === 'published'),
      ...redes.posts.filter(p => !oculta.has(p.id)),
    ].sort(porFecha)
  }, [noticias, redes.posts, ocultas])

  const addNoticia = async (noticia, customId) => {
    const id = customId ?? doc(collection(db, 'noticias')).id
    await setDoc(doc(db, 'noticias', id), noticia)
    return { ...noticia, id }
  }

  const updateNoticia = async (id, data) => {
    await updateDoc(doc(db, 'noticias', id), data)
  }

  const deleteNoticia = async (id) => {
    await deleteDoc(doc(db, 'noticias', id))
  }

  const toggleStatus = async (id) => {
    const noticia = noticias.find(n => n.id === id)
    if (!noticia) return
    await updateDoc(doc(db, 'noticias', id), {
      status: noticia.status === 'published' ? 'draft' : 'published',
    })
  }

  const setPostOculto = async (id, oculto) => {
    await setDoc(doc(db, 'config', 'redes'), { ocultas: oculto ? arrayUnion(id) : arrayRemove(id) }, { merge: true })
  }

  return (
    <NoticiasContext.Provider value={{
      noticias, publicadas, redes, ocultas, loading,
      addNoticia, updateNoticia, deleteNoticia, toggleStatus, setPostOculto,
    }}>
      {children}
    </NoticiasContext.Provider>
  )
}

export const useNoticias = () => useContext(NoticiasContext)
