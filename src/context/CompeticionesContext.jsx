import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import { ordenarPartidos } from '../utils/competicion'

const CompeticionesContext = createContext(null)

export function CompeticionesProvider({ children }) {
  const [ligas, setLigas]       = useState([])
  const [partidos, setPartidos] = useState([])
  const [loadingLigas, setLoadingLigas]       = useState(true)
  const [loadingPartidos, setLoadingPartidos] = useState(true)

  useEffect(() => {
    // On a read error (e.g. rules not yet published) show the empty state instead of loading forever
    const unsubLigas = onSnapshot(collection(db, 'ligas'), snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
      setLigas(list)
      setLoadingLigas(false)
    }, () => setLoadingLigas(false))
    const unsubPartidos = onSnapshot(collection(db, 'partidos'), snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort(ordenarPartidos)
      setPartidos(list)
      setLoadingPartidos(false)
    }, () => setLoadingPartidos(false))
    return () => { unsubLigas(); unsubPartidos() }
  }, [])

  const importarLigas = useCallback(async (seed) => {
    const batch = writeBatch(db)
    for (const { id, ...data } of seed) batch.set(doc(db, 'ligas', id), data)
    await batch.commit()
  }, [])

  const updateLiga = useCallback(async (id, data) => {
    await updateDoc(doc(db, 'ligas', id), data)
  }, [])

  const addPartido = useCallback(async (data) => {
    const id = doc(collection(db, 'partidos')).id
    await setDoc(doc(db, 'partidos', id), { ...data, createdAt: new Date().toISOString() })
    return id
  }, [])

  const updatePartido = useCallback(async (id, data) => {
    await updateDoc(doc(db, 'partidos', id), data)
  }, [])

  const deletePartido = useCallback(async (id) => {
    await deleteDoc(doc(db, 'partidos', id))
  }, [])

  // One batch, so a PDF import is applied completely or not at all
  const importarPartidos = useCallback(async ({ crear, actualizar }) => {
    const batch = writeBatch(db)
    const createdAt = new Date().toISOString()
    for (const data of crear) batch.set(doc(collection(db, 'partidos')), { ...data, createdAt })
    for (const { id, cambios } of actualizar) batch.update(doc(db, 'partidos', id), cambios)
    await batch.commit()
  }, [])

  const value = useMemo(() => ({
    ligas, partidos, loading: loadingLigas || loadingPartidos,
    importarLigas, updateLiga, addPartido, updatePartido, deletePartido, importarPartidos,
  }), [ligas, partidos, loadingLigas, loadingPartidos, importarLigas, updateLiga, addPartido, updatePartido, deletePartido, importarPartidos])

  return (
    <CompeticionesContext.Provider value={value}>
      {children}
    </CompeticionesContext.Provider>
  )
}

export const useCompeticiones = () => useContext(CompeticionesContext)
