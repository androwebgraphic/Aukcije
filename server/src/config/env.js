import 'dotenv/config';
import { z } from 'zod';
const schema = z.object({
PORT: z.coerce.number().default(3000),
DATABASE_URL: z.string().min(1),
SESSION_SECRET: z.string().min(32),
NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
FRONTEND_URL: z.string().url().default('http://localhost:5173'),
});
export const env = schema.parse(process.env);