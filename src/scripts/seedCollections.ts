import mongoose from 'mongoose';
import Collection from '../models/Collection';
import Category from '../models/Category';
import { MONGODB_URI } from '../config/environment';

const COLLECTIONS = [
  {
    name: 'New Arrivals',
    description: 'The freshest pieces just landed — first to the collection, first to the culture.',
    season: 'SS 2025',
    bannerImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Women',
    description: 'Luxury African womenswear crafted for the modern woman.',
    season: 'SS 2025',
    bannerImage: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Men',
    description: 'Heritage-inspired menswear elevated for today.',
    season: 'SS 2025',
    bannerImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Kids',
    description: 'Little ones dressed in heritage.',
    season: 'SS 2025',
    bannerImage: 'https://images.unsplash.com/photo-1471286174890-9c112ac6cff1?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Accessories',
    description: 'Finish every look with intention — bags, jewellery, and more.',
    season: 'SS 2025',
    bannerImage: 'https://images.unsplash.com/photo-1548036161-5337b09e7f9e?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Sale',
    description: 'Luxury at exceptional value — selected pieces, limited time.',
    season: 'Archive',
    bannerImage: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80',
  },
];

const CATEGORIES = [
  {
    name: 'Women',
    description: 'Luxury African womenswear',
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=800&q=80',
    isActive: true,
  },
  {
    name: 'Men',
    description: 'Heritage-inspired menswear',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
    isActive: true,
  },
  {
    name: 'Accessories',
    description: 'Bags, jewellery, and finishing pieces',
    image: 'https://images.unsplash.com/photo-1548036161-5337b09e7f9e?auto=format&fit=crop&w=800&q=80',
    isActive: true,
  },
  {
    name: 'Kids',
    description: 'Children dressed in heritage',
    image: 'https://images.unsplash.com/photo-1471286174890-9c112ac6cff1?auto=format&fit=crop&w=800&q=80',
    isActive: true,
  },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // Seed collections
  let collInserted = 0, collSkipped = 0;
  for (const col of COLLECTIONS) {
    const exists = await Collection.findOne({ name: col.name });
    if (exists) { collSkipped++; continue; }
    await Collection.create(col);
    collInserted++;
  }
  console.log(`Collections — inserted: ${collInserted}, skipped (already exist): ${collSkipped}`);

  // Seed parent categories
  let catInserted = 0, catSkipped = 0;
  for (const cat of CATEGORIES) {
    const exists = await Category.findOne({ name: cat.name });
    if (exists) { catSkipped++; continue; }
    await Category.create(cat);
    catInserted++;
  }
  console.log(`Categories  — inserted: ${catInserted}, skipped (already exist): ${catSkipped}`);

  // Seed subcategories
  const menParent   = await Category.findOne({ name: 'Men' });
  const womenParent = await Category.findOne({ name: 'Women' });
  const kidsParent  = await Category.findOne({ name: 'Kids' });

  const SUBCATEGORIES = [
    // Men
    { name: 'Adire Pants (Tie-Dye)',   description: 'Hand-dyed Adire pants in rich tie-dye patterns.',   parent: menParent?._id,   isActive: true },
    { name: 'Adire Pants (Batik)',      description: 'Hand-waxed Adire pants with classic batik finish.', parent: menParent?._id,   isActive: true },
    { name: 'Plain Pants',              description: 'Clean-cut tailored plain trousers for men.',         parent: menParent?._id,   isActive: true },
    // Women
    { name: 'Pants',                    description: 'Tailored and casual women\'s pants.',                parent: womenParent?._id, isActive: true },
    { name: 'Co-ord Sets',              description: 'Matching two-piece sets — top and bottom.',          parent: womenParent?._id, isActive: true },
    { name: 'Dresses',                  description: 'Evening, day, and occasion dresses.',                parent: womenParent?._id, isActive: true },
    // Kids
    { name: 'Kiddies Dresses',          description: 'Adorable dresses for girls.',                       parent: kidsParent?._id,  isActive: true },
    { name: 'Kiddies Clothes',          description: 'Full outfits and separates for boys and girls.',     parent: kidsParent?._id,  isActive: true },
  ];

  let subInserted = 0, subSkipped = 0;
  for (const sub of SUBCATEGORIES) {
    const exists = await Category.findOne({ name: sub.name, parent: sub.parent });
    if (exists) { subSkipped++; continue; }
    await Category.create(sub);
    subInserted++;
  }
  console.log(`Subcategories — inserted: ${subInserted}, skipped (already exist): ${subSkipped}`);

  await mongoose.disconnect();
  console.log('Done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
