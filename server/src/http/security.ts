import { timingSafeEqual } from 'node:crypto'
import { resolve, sep } from 'node:path'
import type { FastifyReply, FastifyRequest } from 'fastify'
import '@fastify/cookie'

export function isPathInside(root: string, p: string): boolean {
  const r = resolve(root), t = resolve(p)
  return t === r || t.startsWith(r + sep)
}

function safeEqual(a: string | undefined, b: string): boolean {
  if (a === undefined) return false
  const ba = Buffer.from(a), bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return timingSafeEqual(ba, bb)
}

export function makeRequireAdmin(adminToken: string) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const q = (req.query as Record<string, string>)?.key
    const cookie = req.cookies?.admin
    if (safeEqual(q, adminToken)) {
      // no `secure`: admin is accessed over http://localhost by design (guests never get this cookie)
      reply.setCookie('admin', adminToken, { path: '/', httpOnly: true, sameSite: 'strict' })
      return
    }
    // The `return` is what stops the request here: with a bare send() this hook
    // resolves while the 401 is still on its way out, and as soon as any onSend
    // hook is async the route handler runs anyway.
    if (!safeEqual(cookie, adminToken)) return reply.code(401).send({ error: 'admin required' })
  }
}
