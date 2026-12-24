import { openDatabase } from './database.js';

const db = openDatabase();
console.log('Database ready. Applied migrations:', db.prepare('SELECT name FROM migrations').all());
db.close();
