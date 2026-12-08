/**
 * Скрипт чіпає ЛИШЕ дані демо-користувача: його записи, нотатки й акаунт створюються заново, інших
 * користувачів не зачіпає.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from '../src/models/User.js';
import { MediaItem } from '../src/models/MediaItem.js';
import { JournalNote } from '../src/models/JournalNote.js';
import { hashPassword } from '../src/utils/password.js';
import { DEMO_USER, DEMO_ITEMS, DEMO_LINKS, DEMO_NOTES } from './demoData.js';

const DAY_MS = 24 * 60 * 60 * 1000;

async function removeOldDemoUser() {
  const oldUser = await User.findOne({ email: DEMO_USER.email });
  if (!oldUser) return;
  await MediaItem.deleteMany({ userId: oldUser._id });
  await JournalNote.deleteMany({ userId: oldUser._id });
  await oldUser.deleteOne();
  console.log('Попереднього демо-користувача видалено');
}

async function createItems(userId) {
  const itemsByKey = {};
  for (const { key, daysAgo, ...data } of DEMO_ITEMS) {
    const item = await MediaItem.create({ ...data, userId });
    const date = new Date(Date.now() - daysAgo * DAY_MS);
    // Через драйвер MongoDB напряму (collection), а не через модель: при увімкнених timestamps
    // Mongoose вважає createdAt незмінним і мовчки викинув би його з оновлення
    await MediaItem.collection.updateOne({ _id: item._id }, { $set: { createdAt: date, updatedAt: date } });
    itemsByKey[key] = item;
  }
  return itemsByKey;
}

async function createLinks(itemsByKey) {
  for (const [firstKey, secondKey] of DEMO_LINKS) {
    const first = itemsByKey[firstKey];
    const second = itemsByKey[secondKey];
    await MediaItem.updateOne({ _id: first._id }, { $addToSet: { relatedItems: second._id } }, { timestamps: false });
    await MediaItem.updateOne({ _id: second._id }, { $addToSet: { relatedItems: first._id } }, { timestamps: false });
  }
}

async function createNotes(userId, itemsByKey) {
  for (const [key, text] of DEMO_NOTES) {
    const mediaId = itemsByKey[key]._id;
    await JournalNote.create({ userId, mediaId, text });
    await MediaItem.updateOne({ _id: mediaId }, { $set: { updatedAt: new Date() } }, { timestamps: false });
  }
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`База: ${mongoose.connection.name}`);

  await removeOldDemoUser();
  const passwordHash = await hashPassword(DEMO_USER.password);
  const user = await User.create({ email: DEMO_USER.email, username: DEMO_USER.username, passwordHash });

  const itemsByKey = await createItems(user._id);
  await createLinks(itemsByKey);
  await createNotes(user._id, itemsByKey);

  console.log(`Готово: ${DEMO_ITEMS.length} записів, ${DEMO_LINKS.length} зв’язків, ${DEMO_NOTES.length} нотаток`);
  console.log(`Вхід: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('Помилка наповнення бази:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
