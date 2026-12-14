import { useEffect } from 'react'
import { useLocation, matchPath } from 'react-router-dom'
import { useEquipos } from '../context/EquiposContext'
import { useNoticias } from '../context/NoticiasContext'

// Title and description that Google (and WhatsApp/redes previews) show for each page.
const SITE = 'https://sporttimefemeni.es'
const CLUB = 'Sporttime Femení Vila-real'
const POR_DEFECTO = {
  titulo: `${CLUB} — Club de fútbol femenino en Vila-real`,
  descripcion: 'Club de fútbol femenino de Vila-real (Castellón). Primer equipo, juvenil, cadete, infantil y alevín: plantillas, calendario, clasificaciones, noticias e inscripciones.',
}

const PAGINAS = {
  '/equipos':             { titulo: `Equipos — ${CLUB}`, descripcion: 'Los equipos del club: Primer Equipo, Juvenil, Cadete, Infantil y Alevín. Plantillas, cuerpo técnico y estadísticas de cada jugadora.' },
  '/noticias':            { titulo: `Noticias — ${CLUB}`, descripcion: 'Actualidad del club de fútbol femenino de Vila-real: crónicas de partidos, eventos, torneos e inscripciones.' },
  '/calendario':          { titulo: `Calendario de partidos — ${CLUB}`, descripcion: 'Calendario y resultados de todos los equipos del Sporttime Femení Vila-real, jornada a jornada: fechas, horarios y campos.' },
  '/clasificacion':       { titulo: `Clasificación — ${CLUB}`, descripcion: 'Clasificación actualizada de las ligas de la FFCV en las que juegan los equipos del Sporttime Femení Vila-real.' },
  '/inscripciones':       { titulo: `Inscripciones y renovaciones — ${CLUB}`, descripcion: '¿Quieres jugar al fútbol en Vila-real? Inscríbete o renueva en el Sporttime Femení: equipos femeninos desde alevín hasta el primer equipo.' },
  '/patrocinadores':      { titulo: `Patrocinadores — ${CLUB}`, descripcion: 'Las empresas y entidades que apoyan al fútbol femenino en Vila-real con el Sporttime Femení.' },
  '/historia':            { titulo: `Historia del club — ${CLUB}`, descripcion: 'La historia del Sporttime Femení Vila-real: cómo nació el club, su trayectoria y su palmarés.' },
  '/tienda':              { titulo: `Tienda — ${CLUB}`, descripcion: 'Ropa y equipaciones oficiales del Sporttime Femení Vila-real.' },
  '/aviso-legal':         { titulo: `Aviso legal — ${CLUB}`, descripcion: POR_DEFECTO.descripcion },
  '/politica-privacidad': { titulo: `Política de privacidad — ${CLUB}`, descripcion: POR_DEFECTO.descripcion },
}

const corta = (s = '', n = 155) => {
  const t = s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t
}

function setMeta(atributo, nombre, valor) {
  let el = document.head.querySelector(`meta[${atributo}="${nombre}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(atributo, nombre); document.head.appendChild(el) }
  el.setAttribute('content', valor)
}

export default function MetaPagina() {
  const { pathname } = useLocation()
  const { equipos } = useEquipos()
  const { noticias } = useNoticias()

  let meta = PAGINAS[pathname] ?? POR_DEFECTO
  let imagen = `${SITE}/logo.png`

  const enEquipo = matchPath('/equipos/:id', pathname)
  const enNoticia = matchPath('/noticias/:id', pathname)
  if (enEquipo) {
    const e = equipos.find(x => x.id === enEquipo.params.id)
    if (e) meta = {
      titulo: `${e.name} — ${CLUB}`,
      descripcion: `Plantilla del ${e.name} del Sporttime Femení Vila-real: jugadoras, cuerpo técnico, goles y estadísticas de la temporada.`,
    }
  } else if (enNoticia) {
    const n = noticias.find(x => x.id === enNoticia.params.id && x.status === 'published')
    if (n) {
      meta = { titulo: `${n.title} — ${CLUB}`, descripcion: corta(n.content) || POR_DEFECTO.descripcion }
      if (/^https:\/\//.test(n.image ?? '')) imagen = n.image
    }
  }

  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    const url = SITE + (pathname === '/' ? '/' : pathname.replace(/\/$/, ''))
    document.title = meta.titulo
    setMeta('name', 'description', meta.descripcion)
    setMeta('property', 'og:title', meta.titulo)
    setMeta('property', 'og:description', meta.descripcion)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', imagen)
    document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url)
  }, [pathname, meta.titulo, meta.descripcion, imagen])

  return null
}
