/**
 * Merge duplicate user records that share the same email (e.g. Google + GitHub sign-in).
 *
 * Usage: npm run dedupe-users
 */
import { config } from 'dotenv';
import mongoose from 'mongoose';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env') });

interface UserRecord {
  _id: mongoose.Types.ObjectId;
  email: string;
  role: string;
  status: string;
  telegramChatId: string | null;
  location: unknown;
  createdAt: Date;
}

async function main(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('MONGODB_URI is not set');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  const users = mongoose.connection.collection<UserRecord>('users');

  const duplicates = await users
    .aggregate<{ _id: string; count: number; ids: mongoose.Types.ObjectId[] }>([
      { $group: { _id: { $toLower: '$email' }, count: { $sum: 1 }, ids: { $push: '$_id' } } },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();

  if (duplicates.length === 0) {
    console.log('No duplicate emails found.');
    await mongoose.disconnect();
    return;
  }

  for (const group of duplicates) {
    const docs = await users.find({ _id: { $in: group.ids } }).toArray();

    const keeper = docs.sort((a, b) => {
      if (a.role === 'admin' && b.role !== 'admin') return -1;
      if (b.role === 'admin' && a.role !== 'admin') return 1;
      if (a.status === 'approved' && b.status !== 'approved') return -1;
      if (b.status === 'approved' && a.status !== 'approved') return 1;
      return a.createdAt.getTime() - b.createdAt.getTime();
    })[0];

    const toRemove = docs.filter((d) => !d._id.equals(keeper._id));

    for (const dup of toRemove) {
      const patch: Partial<UserRecord> = {};
      if (!keeper.telegramChatId && dup.telegramChatId) {
        patch.telegramChatId = dup.telegramChatId;
      }
      if (!keeper.location && dup.location) {
        patch.location = dup.location;
      }
      if (Object.keys(patch).length > 0) {
        await users.updateOne({ _id: keeper._id }, { $set: patch });
      }
      await users.deleteOne({ _id: dup._id });
      console.log(`Merged ${dup.email}: kept ${keeper._id.toString()}, removed ${dup._id.toString()}`);
    }
  }

  console.log('Done.');
  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  console.error('dedupe-users failed:', error);
  process.exit(1);
});
