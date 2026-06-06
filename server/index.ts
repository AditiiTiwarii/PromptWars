import 'dotenv/config'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { HttpError, generateSupport } from './support'

const app = express()
const isVercel = process.env.VERCEL === '1'

app.set('trust proxy', isVercel)
app.use(helmet())
app.use(express.json({ limit: '80kb' }))

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (allowedOrigins.includes(origin)) return callback(null, true)
      if (origin.endsWith('.vercel.app')) return callback(null, true)
      return callback(new Error('Origin not allowed by CORS'))
    },
    methods: ['GET', 'POST'],
  }),
)

app.use(
  '/api',
  rateLimit({
    windowMs: 60_000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
  }),
)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'mindease-support' })
})

app.post('/api/support', async (req, res, next) => {
  try {
    const result = await generateSupport(req.body)
    res.status(200).json(result)
  } catch (err) {
    next(err)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }
  if (err instanceof Error && err.message.includes('CORS')) {
    res.status(403).json({ error: 'Origin not allowed.' })
    return
  }
  console.error('unhandled server error:', err)
  res.status(500).json({ error: 'Unexpected server error.' })
})

if (!isVercel && process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT ?? 8788)
  app.listen(port, () => {
    console.log(`MindEase server listening on http://localhost:${port}`)
  })
}

export default app
