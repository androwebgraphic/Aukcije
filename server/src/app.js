import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import kategorijeRoutes from './routes/kategorije.js';
import korisniciRoutes from './routes/korisnici.js';
import oznakeRoutes from './routes/oznake.js';
import predmetiRoutes from './routes/predmeti.js';
import slikeRoutes from './routes/slike.js';
import ponudeRoutes from './routes/ponude.js';
import omiljeniRoutes from './routes/omiljeni.js';
import statistikaRoutes from './routes/statistika.js';
import obavijestiRoutes from './routes/obavijesti.js';
import razgovoriRoutes from './routes/razgovori.js';
import mojeAukcijeRoutes from './routes/mojeAukcije.js';
import { errorHandler } from './middleware/error.js';
import { uploadDir } from './middleware/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PgSession = connectPgSimple(session);

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet({ hsts: env.NODE_ENV === 'production' }));
app.use(express.json({ limit: '1mb' }));

app.use(
  session({
    store: new PgSession({
      conString: env.DATABASE_URL,
      createTableIfMissing: true,
    }),
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

app.use(
  '/uploads',
  express.static(uploadDir, {
    maxAge: '30d',
  })
);

app.get('/api/health', (req, res) => {
  res.json({ success: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/kategorije', kategorijeRoutes);
app.use('/api/korisnici', korisniciRoutes);
app.use('/api/oznake', oznakeRoutes);
app.use('/api/predmeti', predmetiRoutes);

// rute koje dijele /api prefiks i imaju svoje podputanje
app.use('/api', slikeRoutes);
app.use('/api', ponudeRoutes);
app.use('/api', omiljeniRoutes);
app.use('/api', statistikaRoutes);
if (env.CHAT_ENABLED) {
  app.use('/api', obavijestiRoutes);
  app.use('/api', razgovoriRoutes);
}

app.use('/api', mojeAukcijeRoutes);

if (env.NODE_ENV === 'production') {
  const dist = path.resolve(__dirname, '../../client/dist');

  app.use(express.static(dist));

  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }

    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use(errorHandler);

export default app;
