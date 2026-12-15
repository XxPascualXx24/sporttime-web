import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTienda, tallasDe, stockDe, euros } from '../context/TiendaContext'
import { useEquipos } from '../context/EquiposContext'
import styles from './Tienda.module.css'

const CLAVE_CESTA = 'sporttime-cesta'
const leerCesta = () => { try { return JSON.parse(localStorage.getItem(CLAVE_CESTA)) ?? [] } catch { return [] } }

export default function Tienda() {
  const { productos, loading, ajustes } = useTienda()
  const [categoria, setCategoria] = useState('Todo')
  const [abierto, setAbierto] = useState(null)   // product in the detail window
  const [cesta, setCesta] = useState(leerCesta)
  const [verCesta, setVerCesta] = useState(false)
  const [hecho, setHecho] = useState(null)       // { codigo, total }

  useEffect(() => { localStorage.setItem(CLAVE_CESTA, JSON.stringify(cesta)) }, [cesta])

  const abierta = ajustes.abierta === true
  const visibles = productos.filter(p => p.activo !== false)
  const categorias = ['Todo', ...new Set(visibles.map(p => p.categoria).filter(Boolean))]
  const lista = visibles.filter(p => categoria === 'Todo' || p.categoria === categoria)
  // the cart keeps product ids; prices always come from the current catalogue
  const lineas = cesta.map(l => ({ ...l, producto: productos.find(p => p.id === l.productoId) })).filter(l => l.producto)
  const unidades = lineas.reduce((n, l) => n + l.cantidad, 0)

  const anadir = (linea) => {
    setCesta(c => {
      const i = c.findIndex(x => x.productoId === linea.productoId && x.talla === linea.talla && (x.personalizacion ?? '') === (linea.personalizacion ?? ''))
      if (i < 0) return [...c, linea]
      return c.map((x, j) => j === i ? { ...x, cantidad: x.cantidad + linea.cantidad } : x)
    })
    setAbierto(null)
    setVerCesta(true)
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.kicker}>Ropa oficial del club</p>
        <h1 className={styles.title}>Tienda</h1>
        <p className={styles.lead}>
          {abierta
            ? 'Haz tu pedido aquí y recógelo en el club. Lo que no tengamos en stock se pide al proveedor.'
            : 'Muy pronto podrás hacer aquí tus pedidos. Mientras tanto, consulta precios y tallas.'}
        </p>
      </section>

      <div className="container">
        {categorias.length > 2 && (
          <div className={styles.filters}>
            {categorias.map(c => (
              <button key={c} className={`${styles.filter} ${categoria === c ? styles.filterActive : ''}`} onClick={() => setCategoria(c)}>
                {c}
              </button>
            ))}
          </div>
        )}

        {loading ? <p className={styles.empty}>Cargando…</p>
          : lista.length === 0 ? <p className={styles.empty}>Todavía no hay productos.</p>
          : (
            <div className={styles.grid}>
              {lista.map(p => {
                const hayStock = tallasDe(p).some(t => t.stock > 0)
                return (
                  <button key={p.id} className={styles.card} onClick={() => setAbierto(p)}>
                    <div className={styles.img}>
                      {p.foto ? <img src={p.foto} alt={p.nombre} loading="lazy" /> : <img src="/logo.png" alt="" className={styles.imgLogo} />}
                      {hayStock && <span className={styles.stockTag}>En stock</span>}
                    </div>
                    <div className={styles.cardBody}>
                      <span className={styles.cat}>{p.categoria}</span>
                      <h3 className={styles.name}>{p.nombre}</h3>
                      <p className={styles.price}>{euros(p.precio)}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
      </div>

      {abierta && unidades > 0 && !verCesta && (
        <button className={styles.cestaBtn} onClick={() => setVerCesta(true)}>
          🛍️ Ver cesta <span className={styles.cestaCount}>{unidades}</span>
        </button>
      )}

      {abierto && <Producto producto={abierto} abierta={abierta} onAnadir={anadir} onClose={() => setAbierto(null)} />}

      {verCesta && (
        <Cesta
          lineas={lineas}
          setCesta={setCesta}
          onClose={() => setVerCesta(false)}
          onHecho={(r) => { setHecho(r); setCesta([]); setVerCesta(false) }}
        />
      )}

      {hecho && (
        <div className={styles.overlay} onClick={() => setHecho(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.okIcon}>✓</div>
            <h2 className={styles.modalTitle}>¡Pedido recibido!</h2>
            <p className={styles.codigo}>Número de pedido: <strong>{hecho.codigo}</strong></p>
            <p className={styles.total}>Total: <strong>{euros(hecho.total)}</strong></p>
            {ajustes.instrucciones && <p className={styles.instrucciones}>{ajustes.instrucciones}</p>}
            <p className={styles.mutedP}>Guarda el número de pedido. El club se pondrá en contacto contigo.</p>
            <button className={styles.btnPink} onClick={() => setHecho(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </main>
  )
}

function Producto({ producto: p, abierta, onAnadir, onClose }) {
  const tallas = tallasDe(p)
  const [talla, setTalla] = useState(tallas.length === 1 ? tallas[0].talla : '')
  const [cantidad, setCantidad] = useState(1)
  const [texto, setTexto] = useState('')
  const stock = talla ? stockDe(p, talla) : 0

  const enviar = (e) => {
    e.preventDefault()
    onAnadir({ productoId: p.id, talla, cantidad, ...(p.personalizable && texto.trim() ? { personalizacion: texto.trim() } : {}) })
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={`${styles.modal} ${styles.modalProducto}`} onClick={e => e.stopPropagation()} onSubmit={enviar}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar">×</button>
        <div className={styles.modalImg}>
          {p.foto ? <img src={p.foto} alt={p.nombre} /> : <img src="/logo.png" alt="" className={styles.imgLogo} />}
        </div>
        <div className={styles.modalBody}>
          <span className={styles.cat}>{p.categoria}</span>
          <h2 className={styles.modalTitle}>{p.nombre}</h2>
          <p className={styles.modalPrice}>{euros(p.precio)}</p>
          {p.descripcion && <p className={styles.desc}>{p.descripcion}</p>}

          {abierta ? (
            <>
              <p className={styles.fieldLabel}>Talla</p>
              <div className={styles.tallas}>
                {tallas.map(t => (
                  <button
                    type="button"
                    key={t.talla}
                    className={`${styles.talla} ${talla === t.talla ? styles.tallaActiva : ''} ${t.stock > 0 ? styles.tallaStock : ''}`}
                    onClick={() => setTalla(t.talla)}
                  >
                    {t.talla}
                  </button>
                ))}
              </div>
              <p className={styles.disponible}>
                {!talla ? <><span className={styles.dotStock} /> = en stock, el resto por encargo</>
                  : stock >= cantidad ? '✓ En stock: lo tienes en el club'
                  : stock > 0 ? `Quedan ${stock} en stock; el resto se pide por encargo`
                  : `Por encargo${p.plazoEncargo ? ` (${p.plazoEncargo})` : ''}: se pide al proveedor`}
              </p>

              {p.personalizable && (
                <label className={styles.fieldLabel}>
                  {p.textoPersonalizacion || 'Personalización'}
                  <input className={styles.input} value={texto} onChange={e => setTexto(e.target.value)} maxLength={30} placeholder="Ej.: LAURA" />
                </label>
              )}

              <div className={styles.addRow}>
                <div className={styles.qty}>
                  <button type="button" onClick={() => setCantidad(c => Math.max(1, c - 1))} aria-label="Menos">−</button>
                  <span>{cantidad}</span>
                  <button type="button" onClick={() => setCantidad(c => Math.min(20, c + 1))} aria-label="Más">+</button>
                </div>
                <button type="submit" className={styles.btnPink} disabled={!talla}>
                  {talla ? `Añadir · ${euros(p.precio * cantidad)}` : 'Elige una talla'}
                </button>
              </div>
            </>
          ) : (
            <p className={styles.cerrada}>Los pedidos online abrirán muy pronto.</p>
          )}
        </div>
      </form>
    </div>
  )
}

function Cesta({ lineas, setCesta, onClose, onHecho }) {
  const { crearPedido } = useTienda()
  const { equipos } = useEquipos()
  const [form, setForm] = useState({ nombre: '', telefono: '', email: '', jugadora: '', equipo: '', comentario: '' })
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const total = lineas.reduce((s, l) => s + l.producto.precio * l.cantidad, 0)

  const cambiar = (i, delta) => setCesta(c => c
    .map((x, j) => j === i ? { ...x, cantidad: x.cantidad + delta } : x)
    .filter(x => x.cantidad > 0))

  const enviar = async (e) => {
    e.preventDefault()
    setEnviando(true); setError('')
    try {
      const pedido = {
        cliente: Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])),
        lineas: lineas.map(l => ({
          productoId: l.producto.id, nombre: l.producto.nombre, talla: l.talla, cantidad: l.cantidad,
          precio: l.producto.precio, ...(l.personalizacion ? { personalizacion: l.personalizacion } : {}),
        })),
        total,
      }
      const codigo = await crearPedido(pedido)
      onHecho({ codigo, total })
    } catch {
      setError('No se ha podido enviar el pedido. Inténtalo de nuevo en un momento.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <aside className={styles.drawer} onClick={e => e.stopPropagation()}>
        <div className={styles.drawerHead}>
          <h2 className={styles.modalTitle}>Tu cesta</h2>
          <button type="button" className={styles.closeStatic} onClick={onClose} aria-label="Cerrar">×</button>
        </div>

        {lineas.length === 0 ? <p className={styles.empty}>La cesta está vacía.</p> : (
          <form onSubmit={enviar} className={styles.drawerBody}>
            {lineas.map((l, i) => (
              <div key={i} className={styles.linea}>
                <div className={styles.lineaImg}>{l.producto.foto ? <img src={l.producto.foto} alt="" /> : <img src="/logo.png" alt="" className={styles.imgLogo} />}</div>
                <div className={styles.lineaInfo}>
                  <strong>{l.producto.nombre}</strong>
                  <span>Talla {l.talla}{l.personalizacion ? ` · «${l.personalizacion}»` : ''}</span>
                  <div className={styles.qty}>
                    <button type="button" onClick={() => cambiar(i, -1)} aria-label="Menos">−</button>
                    <span>{l.cantidad}</span>
                    <button type="button" onClick={() => cambiar(i, 1)} aria-label="Más">+</button>
                  </div>
                </div>
                <span className={styles.lineaPrecio}>{euros(l.producto.precio * l.cantidad)}</span>
              </div>
            ))}
            <p className={styles.totalRow}><span>Total</span><strong>{euros(total)}</strong></p>

            <h3 className={styles.formTitle}>Tus datos</h3>
            <input className={styles.input} required placeholder="Nombre y apellidos *" value={form.nombre} onChange={e => set('nombre', e.target.value)} maxLength={80} />
            <input className={styles.input} required type="tel" placeholder="Teléfono *" value={form.telefono} onChange={e => set('telefono', e.target.value)} maxLength={20} pattern="[0-9 +]{9,20}" />
            <input className={styles.input} type="email" placeholder="Email (opcional)" value={form.email} onChange={e => set('email', e.target.value)} maxLength={80} />
            <div className={styles.dos}>
              <input className={styles.input} placeholder="Nombre de la jugadora" value={form.jugadora} onChange={e => set('jugadora', e.target.value)} maxLength={80} />
              <select className={styles.input} value={form.equipo} onChange={e => set('equipo', e.target.value)}>
                <option value="">Equipo…</option>
                {equipos.map(eq => <option key={eq.id} value={eq.name}>{eq.name}</option>)}
                <option value="Otro">Otro / no juega en el club</option>
              </select>
            </div>
            <textarea className={styles.input} rows={2} placeholder="Comentario (opcional)" value={form.comentario} onChange={e => set('comentario', e.target.value)} maxLength={400} />
            <label className={styles.check}>
              <input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} required />
              <span>He leído la <Link to="/politica-privacidad" target="_blank">política de privacidad</Link> y acepto que el club use estos datos para gestionar el pedido.</span>
            </label>
            {error && <p className={styles.error}>{error}</p>}
            <button type="submit" className={styles.btnPink} disabled={enviando}>
              {enviando ? 'Enviando…' : `Hacer pedido · ${euros(total)}`}
            </button>
            <p className={styles.mutedP}>No se paga ahora: el club te dirá cómo pagar y cuándo recogerlo.</p>
          </form>
        )}
      </aside>
    </div>
  )
}
