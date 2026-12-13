import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const root = resolve('dist')
const types: Record<string,string> = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml',
  '.webp':'image/webp', '.png':'image/png', '.pdf':'application/pdf',
  '.webmanifest':'application/manifest+json', '.woff2':'font/woff2', '.txt':'text/plain'
}
const server = createServer(async (request,response)=>{
  try {
    const url = new URL(request.url || '/', 'http://127.0.0.1')
    const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)))
    if (!file.startsWith(root+sep) || !['HEAD','GET'].includes(request.method || '')) {
      response.writeHead(403).end()
      return
    }
    const body = await readFile(file)
    response.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-store'})
    response.end(request.method === 'HEAD' ? undefined : body)
  } catch {
    response.writeHead(404).end('File unavailable')
  }
})
server.listen(4173,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4173/'))
