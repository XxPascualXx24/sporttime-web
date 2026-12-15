// Turns a parsed FFCV PDF (see pdfFFCV.js) into the changes to apply to a league.
// Nothing here writes: the admin previews the plan and confirms it.

// Letters and digits only: the FFCV writes the same team as "Vinaròs C.F" in one
// PDF and "Vinaròs C.F." in another, or splits a long name over two lines.
export const clave = (s = '') => s
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]/g, '')

// Drops the group letter at the end: "C.D. Onda 'A'" -> "C.D. Onda"
const sinGrupo = (s = '') => s.replace(/\s*['’‘`´]\s*[A-Za-z]\s*['’‘`´]\s*$/, '')

export function ligaDelPdf(ligas, pdf) {
  return ligas.find(l => clave(l.competicion) === clave(pdf.competicion)) ?? null
}

// The league's name for a team written as `nombre` in a PDF, or null if unknown.
// liga.alias holds the answers the admin gave for names that didn't match.
export function resolverEquipo(liga, nombre) {
  const k = clave(nombre)
  const alias = Object.entries(liga.alias ?? {}).find(([pdf]) => clave(pdf) === k)
  if (alias) return alias[1]

  const equipos = (liga.equipos ?? []).map(e => e.nombre)
  const igual = equipos.find(n => clave(n) === k)
  if (igual) return igual

  // Same club without/with a different group letter, only if there's no doubt which one
  const kg = clave(sinGrupo(nombre))
  const mismos = equipos.filter(n => clave(sinGrupo(n)) === kg)
  return mismos.length === 1 ? mismos[0] : null
}

// Matches of a jornada: create the new ones, update date/time/venue/result of the
// existing ones. Squad, scorers and goalkeeper entered by hand are never touched,
// and a result already entered is not cleared by a PDF that doesn't have it yet.
// When the home team's name is long the FFCV writes both teams as one piece of text
// ("Sp. Benimaclet C.F. 'A' Moncofa F.C.") and the visitor column comes out empty:
// split it where both halves are teams of the league.
function separarEquipos(liga, fila) {
  if (fila.visitante) return fila
  const palabras = fila.local.split(' ')
  for (let i = 1; i < palabras.length; i++) {
    const local = palabras.slice(0, i).join(' ')
    const visitante = palabras.slice(i).join(' ')
    if (resolverEquipo(liga, local) && resolverEquipo(liga, visitante)) return { ...fila, local, visitante }
  }
  return fila
}

export function planPartidos(liga, existentes, pdf) {
  return pdf.partidos.map(original => {
    const fila = separarEquipos(liga, original)
    const local = resolverEquipo(liga, fila.local)
    const visitante = resolverEquipo(liga, fila.visitante)
    if (!local || !visitante) {
      return { estado: 'desconocido', fila, desconocidos: [!local && fila.local, !visitante && fila.visitante].filter(Boolean) }
    }

    const datos = { fecha: fila.fecha, hora: fila.hora, campo: fila.campo }
    if (fila.golesLocal !== null) Object.assign(datos, { golesLocal: fila.golesLocal, golesVisitante: fila.golesVisitante })

    const actual = existentes.find(p =>
      p.ligaId === liga.id && p.jornada === pdf.jornada && p.local === local && p.visitante === visitante)

    if (!actual) {
      return {
        estado: 'nuevo', fila,
        partido: {
          ligaId: liga.id, jornada: pdf.jornada, local, visitante,
          golesLocal: null, golesVisitante: null, convocadas: [], goleadoras: [], porteraId: null,
          ...datos,
        },
      }
    }

    const cambios = Object.fromEntries(
      Object.entries(datos).filter(([k, v]) => (v !== '' || k.startsWith('goles')) && v !== actual[k])
    )
    return Object.keys(cambios).length
      ? { estado: 'actualizar', fila, id: actual.id, cambios }
      : { estado: 'igual', fila, id: actual.id }
  })
}

// Standings: replaces the starting table. Teams that disappear but still appear in
// registered matches are flagged, because those matches would stop counting.
export function planClasificacion(liga, existentes, pdf) {
  // Keep the names the league already uses when they only differ in punctuation,
  // so the registered matches keep counting
  const equipos = pdf.equipos.map(e => ({ ...e, nombre: resolverEquipo(liga, e.nombre) ?? e.nombre }))
  const nuevos = new Set(equipos.map(e => e.nombre))
  const enUso = new Set(existentes.filter(p => p.ligaId === liga.id).flatMap(p => [p.local, p.visitante]))
  return {
    cambios: { equipos, baseJornada: pdf.jornada },
    desaparecen: (liga.equipos ?? []).map(e => e.nombre).filter(n => !nuevos.has(n) && enUso.has(n)),
  }
}
