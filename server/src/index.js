import app from './app.js';
import { env } from './config/env.js';
import { pokreniZatvaranje } from './services/zatvaranje.js';

app.listen(env.PORT, () => {
  console.log(`API radi na http://localhost:${env.PORT}`);
});

if (env.NODE_ENV !== 'test') {
  pokreniZatvaranje();
}
