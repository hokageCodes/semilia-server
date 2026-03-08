/**
 * One-time data migration: old Atlas cluster → new Atlas cluster
 * Run with: npx ts-node --transpile-only migrate.ts
 */
import mongoose from 'mongoose';

const OLD_URI = 'mongodb+srv://pucit:orochimaru1@mfonbooks.krds7.mongodb.net/semilia';
const NEW_URI = 'mongodb+srv://hokage-cluster:mynewcluster2026@cluster0.dptp42u.mongodb.net/semilia';

const COLLECTIONS = [
  'products',
  'collections',
  'users',
  'orders',
  'carts',
  'coupons',
  'wishlists',
  'newsletters',
];

async function migrate() {
  console.log('Connecting to OLD database...');
  const oldConn = await mongoose.createConnection(OLD_URI).asPromise();
  console.log('✓ Old DB connected');

  console.log('Connecting to NEW database...');
  const newConn = await mongoose.createConnection(NEW_URI).asPromise();
  console.log('✓ New DB connected');

  const oldDb = oldConn.db!;
  const newDb = newConn.db!;

  // Auto-discover all collections if not listed
  const existingCollections = (await oldDb.listCollections().toArray()).map(c => c.name);
  const toMigrate = existingCollections.filter(name => !name.startsWith('system.'));

  console.log(`\nFound collections: ${toMigrate.join(', ')}\n`);

  for (const collName of toMigrate) {
    const docs = await oldDb.collection(collName).find({}).toArray();
    if (docs.length === 0) {
      console.log(`  ${collName}: empty, skipping`);
      continue;
    }
    await newDb.collection(collName).deleteMany({}); // clear first to avoid duplicates
    await newDb.collection(collName).insertMany(docs);
    console.log(`  ✓ ${collName}: migrated ${docs.length} documents`);
  }

  await oldConn.close();
  await newConn.close();
  console.log('\nMigration complete!');
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
