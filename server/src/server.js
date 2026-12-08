import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGO_URI);
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Сервер запущено: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Не вдалося запустити сервер:', error.message);
    process.exit(1);
  }
}

start();
