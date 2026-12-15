import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from './AuthContext'

// Shop: products (public), settings in config/tienda (public), orders (anyone can
// place one, only the admin can see them).
export const TALLAS = ['3XS', '2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL']
export const TALLA_UNICA = 'Única'
export const ESTADOS_PEDIDO = {
  pendiente: 'Pendiente de pago',
  pagado:    'Pagado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

// stock of every size the product is sold in ({ talla, stock }[])
export function tallasDe(p) {
  if (p.tallasUnica) return [{ talla: TALLA_UNICA, stock: p.tallas?.find(t => t.talla === TALLA_UNICA)?.stock ?? 0 }]
  return TALLAS.map(t => ({ talla: t, stock: p.tallas?.find(x => x.talla === t)?.stock ?? 0 }))
}
export const stockDe = (p, talla) => tallasDe(p).find(t => t.talla === talla)?.stock ?? 0

export const euros = n => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`

const TiendaContext = createContext(null)

export function TiendaProvider({ children }) {
  const { logged } = useAuth()
  const [productos, setProductos] = useState([])
  const [loading, setLoading]     = useState(true)
  const [ajustes, setAjustes]     = useState({})
  const [todosPedidos, setPedidos] = useState([])
  const pedidos = useMemo(() => (logged ? todosPedidos : []), [logged, todosPedidos])

  useEffect(() => onSnapshot(collection(db, 'productos'), snap => {
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    list.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.nombre.localeCompare(b.nombre, 'es'))
    setProductos(list)
    setLoading(false)
  }, () => setLoading(false)), [])

  useEffect(() => onSnapshot(doc(db, 'config', 'tienda'), s => setAjustes(s.data() ?? {}), () => {}), [])

  useEffect(() => {
    if (!logged) return
    return onSnapshot(collection(db, 'pedidos'), snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (b.creadoEn ?? '').localeCompare(a.creadoEn ?? ''))
      setPedidos(list)
    }, () => setPedidos([]))
  }, [logged])

  const guardarProducto = useCallback(async (id, data) => {
    const ref = id ? doc(db, 'productos', id) : doc(collection(db, 'productos'))
    await setDoc(ref, data, { merge: true })
  }, [])
  const borrarProducto = useCallback(id => deleteDoc(doc(db, 'productos', id)), [])

  const cargarIniciales = useCallback(async (lista) => {
    const batch = writeBatch(db)
    lista.forEach((p, i) => batch.set(doc(collection(db, 'productos')), { foto: null, activo: true, personalizable: false, tallasUnica: false, ...p, orden: i }))
    await batch.commit()
  }, [])

  const guardarAjustes = useCallback(data => setDoc(doc(db, 'config', 'tienda'), data, { merge: true }), [])

  const crearPedido = useCallback(async (pedido) => {
    const ref = doc(collection(db, 'pedidos'))
    const codigo = ref.id.slice(0, 6).toUpperCase()
    await setDoc(ref, { ...pedido, codigo, estado: 'pendiente', creadoEn: new Date().toISOString() })
    return codigo
  }, [])

  // Delivering an order takes what was in stock out of the stock (once).
  const cambiarEstado = useCallback(async (pedido, estado) => {
    const batch = writeBatch(db)
    const descontar = estado === 'entregado' && !pedido.stockDescontado
    const devolver = estado !== 'entregado' && pedido.stockDescontado
    if (descontar || devolver) {
      const porProducto = new Map()
      for (const l of pedido.lineas) {
        const p = productos.find(x => x.id === l.productoId)
        if (!p) continue
        const tallas = porProducto.get(p.id) ?? tallasDe(p).map(t => ({ ...t }))
        const t = tallas.find(x => x.talla === l.talla)
        if (t) t.stock = Math.max(0, t.stock + (descontar ? -l.cantidad : l.cantidad))
        porProducto.set(p.id, tallas)
      }
      porProducto.forEach((tallas, id) => batch.update(doc(db, 'productos', id), { tallas: tallas.filter(t => t.stock > 0) }))
    }
    batch.update(doc(db, 'pedidos', pedido.id), { estado, stockDescontado: estado === 'entregado' ? true : (devolver ? false : !!pedido.stockDescontado) })
    await batch.commit()
  }, [productos])

  const actualizarPedido = useCallback((id, data) => updateDoc(doc(db, 'pedidos', id), data), [])
  const borrarPedido = useCallback(id => deleteDoc(doc(db, 'pedidos', id)), [])

  const value = useMemo(() => ({
    productos, loading, ajustes, pedidos,
    guardarProducto, borrarProducto, cargarIniciales, guardarAjustes,
    crearPedido, cambiarEstado, actualizarPedido, borrarPedido,
  }), [productos, loading, ajustes, pedidos, guardarProducto, borrarProducto, cargarIniciales, guardarAjustes, crearPedido, cambiarEstado, actualizarPedido, borrarPedido])

  return <TiendaContext.Provider value={value}>{children}</TiendaContext.Provider>
}

export const useTienda = () => useContext(TiendaContext)
