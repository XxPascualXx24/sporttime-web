// Turns the club's Instagram and Facebook posts (Meta Graph API) into the same
// shape as a news article, so the website can list them next to the news
// written in the admin. Files starting with "_" are not routes on Vercel.

const GRAPH = 'https://graph.facebook.com/v23.0'
const LIMITE = 12

// 'YYYY-MM-DD' in Spanish time, so a post at 00:30 counts for the right day
function diaEnEspana(iso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(iso))
}

// First line of the text as the title (cut at a word if it is long), the rest as the body
export function tituloYTexto(texto = '', porDefecto) {
  const lineas = texto.split('\n')
  const primera = (lineas.find(l => l.trim()) ?? '').trim()
  if (!primera) return { title: porDefecto, content: '' }

  let title = primera
  let content = texto.slice(texto.indexOf(primera) + primera.length).trim()
  if (title.length > 90) {
    const corte = title.lastIndexOf(' ', 85)
    title = title.slice(0, corte > 40 ? corte : 85).replace(/[\s,.;:–-]+$/, '') + '…'
    content = texto.trim() // the title is cut, so the body keeps the whole text
  }
  return { title, content }
}

export function deInstagram(m) {
  const { title, content } = tituloYTexto(m.caption, 'Publicación de Instagram')
  return {
    id: `ig-${m.id}`,
    fuente: 'instagram',
    tag: 'Instagram',
    status: 'published',
    title,
    content,
    image: m.media_type === 'VIDEO' ? (m.thumbnail_url ?? null) : (m.media_url ?? null),
    esVideo: m.media_type === 'VIDEO',
    link: m.permalink,
    date: diaEnEspana(m.timestamp),
    publicado: new Date(m.timestamp).toISOString(),
  }
}

export function deFacebook(p) {
  const { title, content } = tituloYTexto(p.message, 'Publicación de Facebook')
  return {
    id: `fb-${p.id}`,
    fuente: 'facebook',
    tag: 'Facebook',
    status: 'published',
    title,
    content,
    image: p.full_picture ?? null,
    esVideo: false,
    link: p.permalink_url,
    date: diaEnEspana(p.created_time),
    publicado: new Date(p.created_time).toISOString(),
  }
}

const clave = (t = '') => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 60)

// Many clubs share every Instagram post to Facebook too: keep only the Instagram one
export function unir(instagram, facebook) {
  const textosIg = new Set(instagram.map(p => clave(p.title + p.content)).filter(Boolean))
  const fb = facebook.filter(p => {
    const k = clave(p.title + p.content)
    return !(k && textosIg.has(k))
  })
  return [...instagram, ...fb].sort((a, b) => b.publicado.localeCompare(a.publicado))
}

async function graph(path, token) {
  const sep = path.includes('?') ? '&' : '?'
  const res = await fetch(`${GRAPH}${path}${sep}access_token=${encodeURIComponent(token)}`)
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.error) throw new Error(json.error?.message ?? `HTTP ${res.status}`)
  return json
}

// ── Instagram directly (Instagram API with Instagram Login), no Facebook Page needed ──
// Its tokens last 60 days and can be renewed for another 60 at any time after the
// first day. Renewing keeps the same token string, so renewing it about once a
// day while the site gets visits keeps it alive without storing anything.
const IG = 'https://graph.instagram.com'
let renovado = { token: null, cuando: 0, caduca: null }

async function instagramGet(url) {
  const res = await fetch(url)
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.error) throw new Error(json.error?.message ?? `HTTP ${res.status}`)
  return json
}

async function renovar(token) {
  if (renovado.token === token && Date.now() - renovado.cuando < 12 * 3600e3) return renovado
  try {
    const r = await instagramGet(`${IG}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`)
    renovado = {
      token,
      usar: r.access_token ?? token,
      cuando: Date.now(),
      caduca: r.expires_in ? new Date(Date.now() + r.expires_in * 1000).toISOString() : null,
    }
  } catch {
    // e.g. a token less than a day old can't be renewed yet: just use it
    renovado = { token, usar: token, cuando: Date.now(), caduca: null }
  }
  return renovado
}

export async function leerInstagram(token) {
  const { usar, caduca } = await renovar(token)
  const yo = await instagramGet(`${IG}/v23.0/me?fields=user_id,username&access_token=${encodeURIComponent(usar)}`)
  const r = await instagramGet(`${IG}/v23.0/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=${LIMITE}&access_token=${encodeURIComponent(usar)}`)
  const posts = (r.data ?? []).map(deInstagram).sort((a, b) => b.publicado.localeCompare(a.publicado))
  return { pagina: `@${yo.username}`, posts, errores: [], caduca }
}

// token: a Facebook Page access token with pages_read_engagement and instagram_basic
export async function leerRedes(token) {
  const pagina = await graph('/me?fields=id,name,instagram_business_account', token)
  const errores = []

  // Pages linked to Instagram from Instagram's side expose it as connected_instagram_account
  const conectada = pagina.instagram_business_account ? null
    : await graph('/me?fields=connected_instagram_account', token).then(r => r.connected_instagram_account).catch(() => null)
  const igId = pagina.instagram_business_account?.id ?? conectada?.id
  const instagram = igId
    ? graph(`/${igId}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=${LIMITE}`, token)
      .then(r => (r.data ?? []).map(deInstagram))
      .catch(e => { errores.push(`Instagram: ${e.message}`); return [] })
    : Promise.resolve((errores.push('Instagram: la página de Facebook no tiene una cuenta de Instagram profesional vinculada.'), []))

  // /posts is refused for some Pages; /published_posts and /feed give the same posts
  const campos = `fields=id,message,full_picture,permalink_url,created_time,from&limit=${LIMITE}`
  const facebook = (async () => {
    let ultimo
    for (const ruta of ['posts', 'published_posts', 'feed']) {
      try {
        const r = await graph(`/me/${ruta}?${campos}`, token)
        return (r.data ?? [])
          .filter(p => (p.message || p.full_picture) && (ruta !== 'feed' || !p.from || p.from.id === pagina.id))
          .map(deFacebook)
      } catch (e) { ultimo = (ultimo ? ultimo + " | " : "") + `${ruta}: ${e.message.slice(0, 90)}` }
    }
    errores.push(`Facebook: ${ultimo}`)
    return []
  })()

  const [ig, fb] = await Promise.all([instagram, facebook])

  // When something fails, say what the token can actually do (never the token itself)
  if (errores.length) {
    const info = await graph(`/debug_token?input_token=${encodeURIComponent(token)}`, token)
      .then(r => r.data).catch(() => null)
    if (info) {
      const caduca = info.expires_at ? new Date(info.expires_at * 1000).toLocaleDateString('es-ES') : 'nunca'
      errores.push(`Clave: tipo ${info.type ?? '?'}, caduca ${caduca}, permisos: ${(info.scopes ?? []).join(', ') || 'ninguno'}`)
    }
  }
  return { pagina: pagina.name, posts: unir(ig, fb), errores }
}
