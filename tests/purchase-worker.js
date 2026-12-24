import { parentPort, workerData } from 'node:worker_threads';
import { openDatabase } from '../server/database.js';
import { placeOrder } from '../server/orders.js';

const db = openDatabase(workerData.path);
parentPort.once('message', () => {
  try {
    placeOrder(db, workerData.guest, workerData.body);
    parentPort.postMessage(201);
  } catch (error) {
    if (!error.status) throw error;
    parentPort.postMessage(error.status);
  } finally {
    db.close();
  }
});
parentPort.postMessage('ready');
