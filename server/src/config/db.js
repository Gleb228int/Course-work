import mongoose from 'mongoose';

export async function connectDB(uri) {
  await mongoose.connect(uri);
  console.log(`MongoDB підключено: ${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.connection.close();
}
