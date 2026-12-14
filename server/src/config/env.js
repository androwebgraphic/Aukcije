import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  // U developmentu je chat isključen, u produkciji i testovima uključen.
  CHAT_ENABLED: z.enum(['true', 'false']).optional(),
});

const parsed = schema.parse(process.env);

export const env = {
  ...parsed,
  CHAT_ENABLED:
    parsed.CHAT_ENABLED === undefined
      ? parsed.NODE_ENV !== 'development'
      : parsed.CHAT_ENABLED === 'true',
};
