/* global process */
import { leerRedes } from './_redes.js'

// GET /api/redes → the club's latest Instagram and Facebook posts as news items.
// Cached on Vercel's CDN for 30 minutes, so Meta is asked at most twice an hour.
export default async function handler(req, res) {
  const token = process.env.META_PAGE_TOKEN
  if (!token) {
    res.setHeader('Cache-Control', 's-maxage=300')
    return res.status(200).json({ conectado: false, posts: [], errores: [] })
  }

  try {
    const { pagina, posts, errores } = await leerRedes(token)
    // if something failed, ask again soon so a fixed token shows up quickly
    res.setHeader('Cache-Control', errores.length ? 's-maxage=60' : 's-maxage=1800, stale-while-revalidate=86400')
    return res.status(200).json({ conectado: true, pagina, posts, errores })
  } catch (e) {
    // Usually an expired or revoked token: tell the admin, keep the site working
    res.setHeader('Cache-Control', 's-maxage=300')
    return res.status(200).json({ conectado: false, posts: [], errores: [`Meta: ${e.message}`] })
  }
}
