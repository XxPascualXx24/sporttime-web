/* global process */
import { leerInstagram, leerRedes } from './_redes.js'

// GET /api/redes → the club's latest Instagram (and Facebook) posts as news items.
// Cached on Vercel's CDN for 30 minutes, so Meta is asked at most twice an hour.
// INSTAGRAM_TOKEN (Instagram Login, no Facebook needed) wins over META_PAGE_TOKEN.
export default async function handler(req, res) {
  const igToken = process.env.INSTAGRAM_TOKEN
  const pageToken = process.env.META_PAGE_TOKEN
  if (!igToken && !pageToken) {
    res.setHeader('Cache-Control', 's-maxage=300')
    return res.status(200).json({ conectado: false, posts: [], errores: [] })
  }

  try {
    const { pagina, posts, errores, caduca } = igToken ? await leerInstagram(igToken) : await leerRedes(pageToken)
    // if something failed, ask again soon so a fixed token shows up quickly
    res.setHeader('Cache-Control', errores.length ? 's-maxage=60' : 's-maxage=1800, stale-while-revalidate=86400')
    return res.status(200).json({ conectado: true, pagina, posts, errores, caduca: caduca ?? null })
  } catch (e) {
    // Usually an expired or revoked token: tell the admin, keep the site working
    res.setHeader('Cache-Control', 's-maxage=60')
    return res.status(200).json({ conectado: false, posts: [], errores: [`${igToken ? 'Instagram' : 'Meta'}: ${e.message}`] })
  }
}
