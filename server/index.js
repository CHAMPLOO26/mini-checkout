import { openDatabase } from './database.js';
import { createApp } from './http.js';

const port = Number(process.env.PORT ?? 3000);
const db = openDatabase();
const app = createApp(db);
app.listen(port, '127.0.0.1', () => {
  console.log(`Outpost is ready at http://127.0.0.1:${app.address().port}`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => app.close(() => db.close()));
}
