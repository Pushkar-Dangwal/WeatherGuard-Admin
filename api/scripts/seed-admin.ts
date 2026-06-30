/**
 * Promote an existing user to admin by email.
 *
 * Usage:
 *   npm run seed:admin -- user@example.com
 *
 * Requires MONGODB_URI in api/.env (loaded automatically).
 */
import { config } from 'dotenv';
import mongoose from 'mongoose';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env') });

async function main(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    console.error('Usage: npm run seed:admin -- <email>');
    console.error('Example: npm run seed:admin -- admin@example.com');
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('MONGODB_URI is not set. Add it to api/.env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  try {
    const result = await mongoose.connection
      .collection('users')
      .findOneAndUpdate(
        { email },
        { $set: { role: 'admin' } },
        { returnDocument: 'after' },
      );

    if (!result) {
      console.error(`No user found with email: ${email}`);
      console.error(
        'Sign in once via Google/GitHub OAuth first, then run this script again.',
      );
      process.exit(1);
    }

    console.log(`Success: ${email} is now an admin.`);
    console.log(`  name:   ${result.name}`);
    console.log(`  status: ${result.status}`);
    console.log(`  role:   ${result.role}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('seed:admin failed:', error);
  process.exit(1);
});
