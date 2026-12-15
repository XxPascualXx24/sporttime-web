import { useState } from 'react'
import { useTienda, TALLAS, TALLA_UNICA, ESTADOS_PEDIDO, tallasDe, stockDe, euros } from '../context/TiendaContext'
import productosIniciales from '../data/productos-iniciales.json'
import ImageUpload from './ImageUpload'
import styles from './AdminTienda.module.css'

export default function AdminTienda() {
  const { pedidos } = useTienda()
  const [seccion, setSeccion] = useState('pedidos')
  const pendientes = pedidos.filter(p => p.estado === 'pendiente').length

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Tienda</h1>
      <p className={styles.sub}>Pedidos de la web, productos con sus tallas y existencias, y ajustes de la tienda.</p>

      <div className={styles.tabs}>
        {[['pedidos', 'Pedidos'], ['resumen', 'Resumen para el proveedor'], ['productos', 'Productos'], ['ajustes', 'Ajustes']].map(([k, t]) => (
          <button key={k} className={`${styles.tab} ${seccion === k ? styles.tabActive : ''}`} onClick={() => setSeccion(k)}>
            {t}{k === 'pedidos' && pendientes > 0 && <span className={styles.count}>{pendientes}</span>}
          </button>
        ))}
      </div>

      {seccion === 'pedidos' && <Pedidos />}
      {seccion === 'resumen' && <Resumen />}
      {seccion === 'productos' && <Productos />}
      {seccion === 'ajustes' && <AjustesCargados />}
    </div>
  )
}

/* ── Orders ─────────────────────────────────────────────── */

const fechaHora = iso => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const soloDigitos = t => (t ?? '').replace(/\D/g, '')

function Pedidos() {
  const { pedidos, productos, cambiarEstado, borrarPedido } = useTienda()
  const [filtro, setFiltro] = useState('abiertos')
  const lista = pedidos.filter(p =>
    filtro === 'todos' ? true : filtro === 'abiertos' ? ['pendiente', 'pagado'].includes(p.estado) : p.estado === filtro)

  return (
    <div>
      <div className={styles.toolbar}>
        <div className={styles.chips}>
          {[['abiertos', 'Por entregar'], ...Object.entries(ESTADOS_PEDIDO), ['todos', 'Todos']].map(([k, t]) => (
            <button key={k} className={`${styles.chip} ${filtro === k ? styles.chipActive : ''}`} onClick={() => setFiltro(k)}>{t}</button>
          ))}
        </div>
        {pedidos.length > 0 && <button className={styles.btnGhost} onClick={() => descargarPedidos(pedidos)}>⬇ Descargar Excel</button>}
      </div>

      {lista.length === 0 && <p className={styles.empty}>No hay pedidos aquí.</p>}

      {lista.map(p => (
        <article key={p.id} className={styles.pedido}>
          <header className={styles.pedidoHead}>
            <div>
              <strong className={styles.codigo}>#{p.codigo}</strong>
              <span className={styles.muted}> · {fechaHora(p.creadoEn)}</span>
            </div>
            <select className={`${styles.estado} ${styles['estado_' + p.estado]}`} value={p.estado} onChange={e => cambiarEstado(p, e.target.value)}>
              {Object.entries(ESTADOS_PEDIDO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </header>

          <div className={styles.cliente}>
            <span><strong>{p.cliente?.nombre}</strong></span>
            <a href={`tel:${soloDigitos(p.cliente?.telefono)}`}>📞 {p.cliente?.telefono}</a>
            <a href={`https://wa.me/34${soloDigitos(p.cliente?.telefono).replace(/^34/, '')}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
            {p.cliente?.email && <a href={`mailto:${p.cliente.email}`}>✉ {p.cliente.email}</a>}
            {(p.cliente?.jugadora || p.cliente?.equipo) && <span>⚽ {[p.cliente.jugadora, p.cliente.equipo].filter(Boolean).join(' · ')}</span>}
          </div>
          {p.cliente?.comentario && <p className={styles.comentario}>“{p.cliente.comentario}”</p>}

          <table className={styles.lineas}>
            <tbody>
              {p.lineas.map((l, i) => {
                const prod = productos.find(x => x.id === l.productoId)
                const stock = prod ? stockDe(prod, l.talla) : 0
                return (
                  <tr key={i}>
                    <td>{l.cantidad} ×</td>
                    <td><strong>{l.nombre}</strong> · {l.talla}{l.personalizacion && <span className={styles.perso}> «{l.personalizacion}»</span>}</td>
                    <td className={styles.muted}>
                      {['pendiente', 'pagado'].includes(p.estado) && (stock >= l.cantidad ? '✓ en stock' : stock > 0 ? `${stock} en stock, resto por encargo` : 'por encargo')}
                      {prod && prod.precio !== l.precio && <span className={styles.aviso}> · ojo: precio actual {euros(prod.precio)}</span>}
                    </td>
                    <td className={styles.num}>{euros(l.precio * l.cantidad)}</td>
                  </tr>
                )
              })}
              <tr className={styles.totalRow}><td /><td>Total</td><td /><td className={styles.num}>{euros(p.total)}</td></tr>
            </tbody>
          </table>

          <footer className={styles.pedidoFoot}>
            <span className={styles.muted}>
              {p.estado === 'entregado' ? 'Lo que había en stock ya se ha descontado.' : 'Al marcarlo como entregado se descuenta del stock.'}
            </span>
            <button className={styles.btnDel} onClick={() => window.confirm(`¿Borrar el pedido #${p.codigo}? No se puede deshacer.`) && borrarPedido(p.id)}>Borrar</button>
          </footer>
        </article>
      ))}
    </div>
  )
}

// Spreadsheet (Excel opens it) with one row per item ordered
function descargarPedidos(pedidos) {
  const cabecera = ['Pedido', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Email', 'Jugadora', 'Equipo', 'Producto', 'Talla', 'Personalización', 'Cantidad', 'Precio', 'Importe', 'Comentario']
  const filas = pedidos.flatMap(p => p.lineas.map(l => [
    p.codigo, new Date(p.creadoEn).toLocaleString('es-ES'), ESTADOS_PEDIDO[p.estado], p.cliente?.nombre, p.cliente?.telefono, p.cliente?.email,
    p.cliente?.jugadora, p.cliente?.equipo, l.nombre, l.talla, l.personalizacion, l.cantidad,
    String(l.precio).replace('.', ','), String(l.precio * l.cantidad).replace('.', ','), p.cliente?.comentario,
  ]))
  descargarCsv(`pedidos-tienda-${new Date().toISOString().slice(0, 10)}.csv`, [cabecera, ...filas])
}

function descargarCsv(nombre, filas) {
  const celda = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '﻿' + filas.map(f => f.map(celda).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = nombre
  a.click()
  URL.revokeObjectURL(a.href)
}

/* ── What to order from the supplier ────────────────────── */

function Resumen() {
  const { pedidos, productos } = useTienda()
  const abiertos = pedidos.filter(p => ['pendiente', 'pagado'].includes(p.estado))
  const [pagados, setPagados] = useState(false)
  const base = pagados ? abiertos.filter(p => p.estado === 'pagado') : abiertos

  const filas = new Map()
  for (const p of base) for (const l of p.lineas) {
    const k = `${l.productoId}|${l.talla}`
    const f = filas.get(k) ?? { productoId: l.productoId, nombre: l.nombre, talla: l.talla, cantidad: 0, nombres: [] }
    f.cantidad += l.cantidad
    if (l.personalizacion) f.nombres.push(...Array(l.cantidad).fill(l.personalizacion))
    filas.set(k, f)
  }
  const lista = [...filas.values()].map(f => {
    const prod = productos.find(x => x.id === f.productoId)
    const stock = prod ? stockDe(prod, f.talla) : 0
    return { ...f, stock, pedir: Math.max(0, f.cantidad - stock) }
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || TALLAS.indexOf(a.talla) - TALLAS.indexOf(b.talla))

  return (
    <div>
      <p className={styles.hint}>
        Suma de lo que se ha pedido y aún no se ha entregado, por producto y talla, restando lo que hay en stock.
        La columna «A pedir» es lo que hay que encargar al proveedor.
      </p>
      <div className={styles.toolbar}>
        <label className={styles.checkLabel}>
          <input type="checkbox" checked={pagados} onChange={e => setPagados(e.target.checked)} /> Solo pedidos ya pagados
        </label>
        {lista.length > 0 && (
          <button className={styles.btnGhost} onClick={() => descargarCsv(`a-pedir-proveedor-${new Date().toISOString().slice(0, 10)}.csv`, [
            ['Producto', 'Talla', 'Pedido', 'En stock', 'A pedir', 'Nombres a estampar'],
            ...lista.map(f => [f.nombre, f.talla, f.cantidad, f.stock, f.pedir, f.nombres.join(', ')]),
          ])}>⬇ Descargar Excel</button>
        )}
      </div>
      {lista.length === 0 ? <p className={styles.empty}>No hay pedidos por entregar.</p> : (
        <table className={styles.tabla}>
          <thead><tr><th>Producto</th><th>Talla</th><th className={styles.num}>Pedido</th><th className={styles.num}>En stock</th><th className={styles.num}>A pedir</th><th>Nombres a estampar</th></tr></thead>
          <tbody>
            {lista.map(f => (
              <tr key={f.productoId + f.talla}>
                <td><strong>{f.nombre}</strong></td><td>{f.talla}</td>
                <td className={styles.num}>{f.cantidad}</td><td className={styles.num}>{f.stock}</td>
                <td className={`${styles.num} ${f.pedir ? styles.pedir : ''}`}>{f.pedir}</td>
                <td className={styles.muted}>{f.nombres.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/* ── Products ───────────────────────────────────────────── */

const vacio = { nombre: '', categoria: '', precio: '', descripcion: '', foto: null, personalizable: false, textoPersonalizacion: '', tallasUnica: false, stock: {}, plazoEncargo: '', activo: true, orden: 0 }

function Productos() {
  const { productos, guardarProducto, borrarProducto, cargarIniciales } = useTienda()
  const [editando, setEditando] = useState(null) // 'nuevo' | product id
  const [form, setForm] = useState(vacio)
  const [cargando, setCargando] = useState(false)
  const categorias = [...new Set(productos.map(p => p.categoria).filter(Boolean))]

  const abrir = (p) => {
    setEditando(p?.id ?? 'nuevo')
    setForm(p ? {
      ...vacio, ...p, precio: String(p.precio),
      stock: Object.fromEntries((p.tallas ?? []).map(t => [t.talla, String(t.stock)])),
    } : { ...vacio, orden: productos.length })
  }
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const guardar = async (e) => {
    e.preventDefault()
    const tallas = (form.tallasUnica ? [TALLA_UNICA] : TALLAS)
      .map(t => ({ talla: t, stock: Math.max(0, parseInt(form.stock[t], 10) || 0) }))
      .filter(t => t.stock > 0)
    const resto = { ...form }
    delete resto.stock
    delete resto.id
    await guardarProducto(editando === 'nuevo' ? null : editando, {
      ...resto, precio: Number(String(form.precio).replace(',', '.')), orden: Number(form.orden) || 0, tallas,
    })
    setEditando(null)
  }

  if (editando) return (
    <form className={styles.form} onSubmit={guardar}>
      <h3 className={styles.formTitle}>{editando === 'nuevo' ? 'Nuevo producto' : `Editar: ${form.nombre}`}</h3>
      <div className={styles.formGrid}>
        <div>
          <ImageUpload label="Foto" value={form.foto} onChange={v => set('foto', v)} aspect="1/1" />
          <p className={styles.hint}>Mejor una foto cuadrada con fondo blanco o liso.</p>
        </div>
        <div className={styles.fields}>
          <div className={styles.dos}>
            <label className={styles.label}>Nombre *<input className={styles.input} required value={form.nombre} onChange={e => set('nombre', e.target.value)} /></label>
            <label className={styles.label}>Precio de venta (€) *<input className={styles.input} required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" value={form.precio} onChange={e => set('precio', e.target.value)} /></label>
          </div>
          <div className={styles.dos}>
            <label className={styles.label}>Categoría
              <input className={styles.input} list="categorias" value={form.categoria} onChange={e => set('categoria', e.target.value)} placeholder="Equipación, Paseo, Accesorios…" />
              <datalist id="categorias">{categorias.map(c => <option key={c} value={c} />)}</datalist>
            </label>
            <label className={styles.label}>Orden <span className={styles.optional}>(menor = antes)</span><input className={styles.input} type="number" value={form.orden} onChange={e => set('orden', e.target.value)} /></label>
          </div>
          <label className={styles.label}>Descripción<textarea className={styles.input} rows={2} value={form.descripcion} onChange={e => set('descripcion', e.target.value)} /></label>

          <div className={styles.label}>
            Existencias en el club por talla <span className={styles.optional}>(las tallas a 0 se venden por encargo)</span>
            <label className={styles.checkLabel}><input type="checkbox" checked={form.tallasUnica} onChange={e => set('tallasUnica', e.target.checked)} /> Talla única (mochilas, accesorios…)</label>
            <div className={styles.stockGrid}>
              {(form.tallasUnica ? [TALLA_UNICA] : TALLAS).map(t => (
                <label key={t} className={styles.stockCell}>
                  <span>{t}</span>
                  <input className={styles.input} type="number" min="0" value={form.stock[t] ?? ''} placeholder="0"
                    onChange={e => setForm(f => ({ ...f, stock: { ...f.stock, [t]: e.target.value } }))} />
                </label>
              ))}
            </div>
          </div>
          <label className={styles.label}>Plazo si es por encargo <span className={styles.optional}>(opcional, p. ej. «2-3 semanas»)</span>
            <input className={styles.input} value={form.plazoEncargo} onChange={e => set('plazoEncargo', e.target.value)} />
          </label>

          <label className={styles.checkLabel}><input type="checkbox" checked={form.personalizable} onChange={e => set('personalizable', e.target.checked)} /> Se puede personalizar (nombre, número…)</label>
          {form.personalizable && (
            <label className={styles.label}>Qué se le pregunta al cliente
              <input className={styles.input} value={form.textoPersonalizacion} onChange={e => set('textoPersonalizacion', e.target.value)} placeholder="Nombre a estampar (incluido)" />
            </label>
          )}
          <label className={styles.checkLabel}><input type="checkbox" checked={form.activo} onChange={e => set('activo', e.target.checked)} /> Visible en la tienda</label>

          <div className={styles.btns}>
            <button type="submit" className={styles.btnPink}>Guardar</button>
            <button type="button" className={styles.btnGhost} onClick={() => setEditando(null)}>Cancelar</button>
          </div>
        </div>
      </div>
    </form>
  )

  return (
    <div>
      <div className={styles.toolbar}>
        <p className={styles.hint}>El punto verde en una talla de la web indica que hay stock en el club.</p>
        <button className={styles.btnPink} onClick={() => abrir(null)}>+ Añadir producto</button>
      </div>

      {productos.length === 0 && (
        <div className={styles.vacio}>
          <p>Todavía no hay productos.</p>
          <button className={styles.btnPink} disabled={cargando} onClick={async () => { setCargando(true); await cargarIniciales(productosIniciales); setCargando(false) }}>
            {cargando ? 'Cargando…' : `Cargar los ${productosIniciales.length} productos de la tarifa del club`}
          </button>
          <p className={styles.hint}>Con sus precios de venta y el stock actual. Después solo falta añadir las fotos.</p>
        </div>
      )}

      <div className={styles.productos}>
        {productos.map(p => (
          <div key={p.id} className={`${styles.producto} ${p.activo === false ? styles.oculto : ''}`}>
            <div className={styles.thumb}>{p.foto ? <img src={p.foto} alt="" /> : <span>📷</span>}</div>
            <div className={styles.prodInfo}>
              <strong>{p.nombre}</strong>
              <span className={styles.muted}>{p.categoria} · {euros(p.precio)}{p.activo === false ? ' · oculto' : ''}{!p.foto ? ' · sin foto' : ''}</span>
              <span className={styles.stockLine}>
                {tallasDe(p).filter(t => t.stock > 0).map(t => <span key={t.talla} className={styles.stockChip}>{t.talla}: {t.stock}</span>)}
                {!tallasDe(p).some(t => t.stock > 0) && <span className={styles.muted}>Sin stock: todo por encargo</span>}
              </span>
            </div>
            <div className={styles.acciones}>
              <button className={styles.btnGhost} onClick={() => abrir(p)}>Editar</button>
              <button className={styles.btnDel} onClick={() => window.confirm(`¿Borrar «${p.nombre}»?`) && borrarProducto(p.id)}>Borrar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Settings ───────────────────────────────────────────── */

function Ajustes() {
  const { ajustes, guardarAjustes } = useTienda()
  const [abierta, setAbierta] = useState(ajustes.abierta === true)
  const [instrucciones, setInstrucciones] = useState(ajustes.instrucciones ?? '')
  const [guardado, setGuardado] = useState(false)

  const guardar = async (e) => {
    e.preventDefault()
    await guardarAjustes({ abierta, instrucciones: instrucciones.trim() })
    setGuardado(true)
    setTimeout(() => setGuardado(false), 2500)
  }

  return (
    <form className={styles.form} onSubmit={guardar}>
      <label className={styles.checkLabel}>
        <input type="checkbox" checked={abierta} onChange={e => setAbierta(e.target.checked)} />
        <strong>Aceptar pedidos en la web</strong>
      </label>
      <p className={styles.hint}>Si está desactivado, la tienda enseña productos y precios pero no deja pedir.</p>

      <label className={styles.label}>
        Instrucciones de pago y recogida <span className={styles.optional}>(se enseñan al cliente al terminar el pedido)</span>
        <textarea className={styles.input} rows={5} value={instrucciones} onChange={e => setInstrucciones(e.target.value)}
          placeholder={'Paga por Bizum al 6XX XXX XXX indicando el número de pedido, o en efectivo en el club.\nTe avisaremos por WhatsApp cuando esté listo para recoger en el CEM.'} />
      </label>
      <div className={styles.btns}>
        <button type="submit" className={styles.btnPink}>Guardar</button>
        {guardado && <span className={styles.ok}>✓ Guardado</span>}
      </div>
    </form>
  )
}

// the form starts from the saved settings, also when they arrive after opening the tab
function AjustesCargados() {
  const { ajustes } = useTienda()
  return <Ajustes key={`${ajustes.abierta}|${ajustes.instrucciones ?? ''}`} />
}
