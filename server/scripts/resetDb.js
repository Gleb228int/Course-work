/** Захист від випадкового видалення робочих даних: видаляємо лише базу, ім’я якої закінчується на _e2e. */
import 'dotenv/config';
import mongoose from 'mongoose';

async function resetDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
  const dbName = mongoose.connection.name;

  if (!dbName.endsWith('_e2e')) {
    console.error(`Відмова: база "${dbName}" не тестова (ім’я має закінчуватися на _e2e)`);
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.connection.db.dropDatabase();
  console.log(`База "${dbName}" очищена`);
  await mongoose.disconnect();
}

resetDatabase();
