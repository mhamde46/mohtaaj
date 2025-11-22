import { PrismaClient, UserRole, ItemStatus, OfferStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * ============================================================================
 * COMPREHENSIVE SEED DATA
 * ============================================================================
 * This seed file creates:
 * - Badges
 * - Categories (hierarchical)
 * - Demo Users
 * - Items (with various statuses)
 * - Offers
 * - Favorites
 * - Notifications
 * ============================================================================
 */

const defaultBadges = [
  {
    name: 'Verified User',
    description: 'Completed email verification',
    iconUrl: '/badges/verified-user.svg',
  },
  {
    name: 'Early Adopter',
    description: 'Joined in the first 3 months of platform launch',
    iconUrl: '/badges/early-adopter.svg',
  },
  {
    name: 'Trusted Member',
    description: 'Completed 10 transactions with 4.5+ average rating',
    iconUrl: '/badges/trusted-member.svg',
  },
  {
    name: 'Neighborhood Hero',
    description: 'Completed 20 local transactions in your city',
    iconUrl: '/badges/neighborhood-hero.svg',
  },
  {
    name: 'Super Swapper',
    description: 'Successfully completed 15 swaps',
    iconUrl: '/badges/super-swapper.svg',
  },
];

const categories = [
  // Top-level categories
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic devices, gadgets, and accessories',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Mobile Phones', slug: 'mobile-phones', description: 'Smartphones and mobile devices' },
      { name: 'Laptops & Computers', slug: 'laptops-computers', description: 'Personal computers and laptops' },
      { name: 'Cameras', slug: 'cameras', description: 'Digital cameras and photography equipment' },
      { name: 'Audio & Headphones', slug: 'audio-headphones', description: 'Headphones, speakers, and audio equipment' },
    ],
  },
  {
    name: 'Furniture',
    slug: 'furniture',
    description: 'Home and office furniture',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Living Room', slug: 'living-room', description: 'Sofas, tables, and living room furniture' },
      { name: 'Bedroom', slug: 'bedroom', description: 'Beds, wardrobes, and bedroom furniture' },
      { name: 'Office', slug: 'office-furniture', description: 'Desks, chairs, and office equipment' },
    ],
  },
  {
    name: 'Clothing & Fashion',
    slug: 'clothing-fashion',
    description: 'Clothing, shoes, and fashion accessories',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Men\'s Clothing', slug: 'mens-clothing', description: 'Clothing for men' },
      { name: 'Women\'s Clothing', slug: 'womens-clothing', description: 'Clothing for women' },
      { name: 'Kids Clothing', slug: 'kids-clothing', description: 'Clothing for children' },
      { name: 'Shoes', slug: 'shoes', description: 'Footwear for all ages' },
    ],
  },
  {
    name: 'Books & Media',
    slug: 'books-media',
    description: 'Books, magazines, and media',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Books', slug: 'books', description: 'Fiction, non-fiction, and textbooks' },
      { name: 'Magazines', slug: 'magazines', description: 'Magazines and periodicals' },
      { name: 'DVDs & Blu-ray', slug: 'dvds-bluray', description: 'Movies and TV shows' },
    ],
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    description: 'Sports equipment and outdoor gear',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Fitness Equipment', slug: 'fitness-equipment', description: 'Gym and fitness equipment' },
      { name: 'Bicycles', slug: 'bicycles', description: 'Bikes and cycling accessories' },
      { name: 'Camping & Hiking', slug: 'camping-hiking', description: 'Outdoor and camping gear' },
    ],
  },
  {
    name: 'Home & Garden',
    slug: 'home-garden',
    description: 'Home decor and gardening',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Kitchen & Dining', slug: 'kitchen-dining', description: 'Kitchenware and dining items' },
      { name: 'Garden Tools', slug: 'garden-tools', description: 'Gardening tools and equipment' },
      { name: 'Home Decor', slug: 'home-decor', description: 'Decorative items for home' },
    ],
  },
  {
    name: 'Toys & Games',
    slug: 'toys-games',
    description: 'Toys, games, and entertainment',
    iconUrl: 'https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg',
    children: [
      { name: 'Action Figures', slug: 'action-figures', description: 'Action figures and collectibles' },
      { name: 'Board Games', slug: 'board-games', description: 'Board games and puzzles' },
      { name: 'Video Games', slug: 'video-games', description: 'Video games and consoles' },
    ],
  },
];

const demoUsers = [
  {
    email: 'admin@mohtaaj.com',
    name: 'Admin User',
    phone: '+201000000001',
    city: 'Cairo',
    country: 'Egypt',
    password: 'Admin@123',
    role: UserRole.admin,
    isVerified: true,
  },
  {
    email: 'john.doe@example.com',
    name: 'John Doe',
    phone: '+201000000002',
    city: 'Alexandria',
    country: 'Egypt',
    password: 'User@123',
    role: UserRole.user,
    isVerified: true,
  },
  {
    email: 'jane.smith@example.com',
    name: 'Jane Smith',
    phone: '+201000000003',
    city: 'Cairo',
    country: 'Egypt',
    password: 'User@123',
    role: UserRole.user,
    isVerified: true,
  },
  {
    email: 'ahmed.hassan@example.com',
    name: 'Ahmed Hassan',
    phone: '+201000000004',
    city: 'Giza',
    country: 'Egypt',
    password: 'User@123',
    role: UserRole.user,
    isVerified: false,
  },
  {
    email: 'sarah.jones@example.com',
    name: 'Sarah Jones',
    phone: '+201000000005',
    city: 'Cairo',
    country: 'Egypt',
    password: 'User@123',
    role: UserRole.user,
    isVerified: true,
  },
];

const sampleItems = [
  {
    title: 'iPhone 12 Pro - Excellent Condition',
    description: 'Selling my iPhone 12 Pro in excellent condition. Battery health 95%. Comes with original box and charger.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Dining Table - Must Pick Up',
    description: 'Moving out, giving away a solid wood dining table. Seats 6 people. Good condition but has minor scratches.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Gaming Laptop - HP Pavilion',
    description: 'HP Pavilion Gaming Laptop, i7 processor, 16GB RAM, GTX 1660Ti. Great for gaming and work.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Kids Bicycle - Ages 5-8',
    description: 'Blue kids bicycle in great condition. My son outgrew it. Comes with training wheels.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Collection of Classic Novels',
    description: '20 classic novels in excellent condition. Including Dickens, Austen, and Orwell.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Office Chair - Ergonomic',
    description: 'Black ergonomic office chair with lumbar support. Barely used, like new.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.closed,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Yoga Mat and Exercise Ball',
    description: 'Purple yoga mat and blue exercise ball. Great for home workouts.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Sony Wireless Headphones',
    description: 'Sony WH-1000XM4 noise-cancelling headphones. Excellent sound quality.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    isFeatured: true,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  // Additional 40 items
  {
    title: 'Free Kids Toys - Various',
    description: 'Giving away a box of kids toys. My children have outgrown them. Good condition.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Samsung Galaxy S21',
    description: 'Samsung Galaxy S21 in mint condition. 128GB storage, 8GB RAM. Comes with case.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Kitchen Utensils Set',
    description: 'Complete kitchen utensils set. Unused gift. Free to good home.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Mountain Bike - 21 Speed',
    description: '21-speed mountain bike in great condition. Rarely used. Perfect for weekend rides.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Textbooks - Engineering',
    description: 'Engineering textbooks from university. Free for students who need them.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'PlayStation 4 Console',
    description: 'PS4 console with 2 controllers and 5 games. Good condition.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Plant Pots',
    description: 'Various sizes of ceramic plant pots. Moving and can\'t take them.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Dell Monitor 24 inch',
    description: '24-inch Dell monitor, Full HD. Perfect for work from home setup.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Baby Clothes - 0-12 months',
    description: 'Bag of baby clothes in excellent condition. My baby has outgrown them.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Canon DSLR Camera',
    description: 'Canon EOS 750D with 18-55mm lens. Barely used, like new condition.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Bookshelf - Wooden',
    description: 'Solid wood bookshelf, 5 shelves. You must pick up.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Electric Guitar with Amp',
    description: 'Fender electric guitar with amplifier. Great for beginners.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Standing Fan',
    description: 'Working standing fan. Moving and don\'t need it anymore.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'iPad Air 2020',
    description: 'iPad Air 4th generation, 64GB. Includes Apple Pencil and case.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Coffee Table',
    description: 'Glass coffee table with metal frame. Some scratches but sturdy.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Nike Running Shoes - Size 42',
    description: 'Nike Air Zoom Pegasus running shoes. Worn twice, like new.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Desk Lamp',
    description: 'LED desk lamp with adjustable arm. Works perfectly.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Microwave Oven - Samsung',
    description: 'Samsung microwave, 800W. Clean and working perfectly.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Yoga Mat',
    description: 'Purple yoga mat, lightly used. Cleaned and ready to use.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'MacBook Air M1',
    description: 'MacBook Air with M1 chip, 8GB RAM, 256GB SSD. Excellent condition.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Curtains - Beige',
    description: 'Two pairs of beige curtains, 2m length. Clean and ready to hang.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Camping Tent - 4 Person',
    description: 'Coleman 4-person camping tent. Used once, like new.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Wall Mirror',
    description: 'Large wall mirror with decorative frame. Pick up only.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Air Fryer - Phillips',
    description: 'Phillips air fryer, 4.2L capacity. Barely used, works great.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Gardening Tools',
    description: 'Set of gardening tools including shovel, rake, and trowel.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Smart Watch - Samsung Galaxy',
    description: 'Samsung Galaxy Watch 4, 40mm. Includes charger and extra bands.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Floor Lamp',
    description: 'Modern floor lamp with LED bulb. Moving and can\'t take it.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Wireless Keyboard and Mouse',
    description: 'Logitech wireless keyboard and mouse combo. Perfect for office.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Storage Boxes',
    description: 'Plastic storage boxes, various sizes. Great for organizing.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Nikon Camera Lens 50mm',
    description: 'Nikon 50mm f/1.8 prime lens. Sharp and fast, great for portraits.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Kids Books Collection',
    description: 'Collection of children\'s books, ages 3-10. All in good condition.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Bluetooth Speaker - JBL',
    description: 'JBL Flip 5 portable speaker. Waterproof, great sound quality.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Dish Set',
    description: 'Complete dish set for 6 people. Some pieces have minor chips.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Vacuum Cleaner - Dyson',
    description: 'Dyson cordless vacuum cleaner. Powerful suction, like new.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Area Rug',
    description: 'Large area rug, 2x3 meters. Clean, some wear but still nice.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Adidas Sneakers - Limited Edition',
    description: 'Adidas Ultraboost limited edition, size 43. Worn few times.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Office Supplies',
    description: 'Box of office supplies - pens, folders, notebooks, staplers.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Portable Hard Drive 2TB',
    description: 'Western Digital 2TB external hard drive. Fast USB 3.0.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Wooden Hangers',
    description: 'Set of 20 wooden clothes hangers. Good quality.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Gaming Chair - Ergonomic',
    description: 'Racing-style gaming chair with lumbar support. Adjustable height.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Picture Frames',
    description: 'Various picture frames, different sizes. Some minor scratches.',
    isFree: true,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Electric Kettle - Stainless Steel',
    description: 'Stainless steel electric kettle, 1.7L. Fast boiling.',
    isFree: false,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Exercise Bike',
    description: 'Stationary exercise bike. Needs minor adjustment but works.',
    isFree: true,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Wireless Earbuds - AirPods Pro',
    description: 'Apple AirPods Pro with charging case. Excellent condition.',
    isFree: false,
    city: 'Alexandria',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Free Laundry Basket',
    description: 'Large plastic laundry basket with handles. Clean and sturdy.',
    isFree: true,
    city: 'Giza',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
  {
    title: 'Instant Pot Pressure Cooker',
    description: 'Instant Pot 6-quart pressure cooker. Multiple cooking functions.',
    isFree: false,
    city: 'Cairo',
    status: ItemStatus.active,
    images: ['https://img.icons8.com/?size=1200&id=Cr18K2rAhynm&format=jpg'],
  },
];

async function main() {
  console.log('🌱 Starting comprehensive database seeding...\n');

  // 1. Seed Badges
  console.log('📛 Seeding badges...');
  let badgeCount = 0;
  for (const badge of defaultBadges) {
    const existing = await prisma.badge.findFirst({
      where: { name: badge.name },
    });
    if (!existing) {
      await prisma.badge.create({ data: badge });
      badgeCount++;
      console.log(`  ✅ Created badge: ${badge.name}`);
    }
  }
  console.log(`  Total: ${badgeCount} new badges created\n`);

  // 2. Seed Categories (with hierarchy)
  console.log('📁 Seeding categories...');
  let categoryCount = 0;
  for (const category of categories) {
    const { children, ...parentData } = category;

    const existingParent = await prisma.category.findUnique({
      where: { slug: parentData.slug },
    });

    let parent;
    if (!existingParent) {
      parent = await prisma.category.create({ data: parentData });
      categoryCount++;
      console.log(`  ✅ Created category: ${parent.name}`);
    } else {
      parent = existingParent;
    }

    // Create child categories
    if (children) {
      for (const child of children) {
        const existingChild = await prisma.category.findUnique({
          where: { slug: child.slug },
        });
        if (!existingChild) {
          await prisma.category.create({
            data: {
              ...child,
              parentId: parent.id,
            },
          });
          categoryCount++;
          console.log(`    ✅ Created subcategory: ${child.name}`);
        }
      }
    }
  }
  console.log(`  Total: ${categoryCount} new categories created\n`);

  // 3. Seed Users
  console.log('👥 Seeding users...');
  const createdUsers: any[] = [];
  for (const userData of demoUsers) {
    const existing = await prisma.user.findUnique({
      where: { email: userData.email },
    });

    if (!existing) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await prisma.user.create({
        data: {
          email: userData.email,
          name: userData.name,
          phone: userData.phone,
          city: userData.city,
          country: userData.country,
          role: userData.role,
          isVerified: userData.isVerified,
          passwordHash: hashedPassword,
        },
      });
      createdUsers.push(user);
      console.log(`  ✅ Created user: ${user.name} (${user.email})`);
    } else {
      createdUsers.push(existing);
    }
  }
  console.log(`  Total: ${createdUsers.length} users available\n`);

  // 4. Seed Items
  console.log('📦 Seeding items...');
  let itemCount = 0;

  // Get all categories for item assignment
  const allCategories = await prisma.category.findMany({
    where: { parentId: { not: null } }, // Use subcategories
  });

  const categoryMap = {
    'iPhone': allCategories.find(c => c.slug === 'mobile-phones'),
    'Dining Table': allCategories.find(c => c.slug === 'living-room'),
    'Gaming Laptop': allCategories.find(c => c.slug === 'laptops-computers'),
    'Bicycle': allCategories.find(c => c.slug === 'bicycles'),
    'Novels': allCategories.find(c => c.slug === 'books'),
    'Office Chair': allCategories.find(c => c.slug === 'office-furniture'),
    'Yoga Mat': allCategories.find(c => c.slug === 'fitness-equipment'),
    'Headphones': allCategories.find(c => c.slug === 'audio-headphones'),
  };

  // Cycle through users for item ownership
  const userIds = [createdUsers[1], createdUsers[2], createdUsers[3], createdUsers[4]];
  const categoryList = Object.values(categoryMap);

  for (let i = 0; i < sampleItems.length; i++) {
    const itemData = sampleItems[i];
    const owner = userIds[i % userIds.length]; // Cycle through users
    const category = categoryList[i % categoryList.length]; // Cycle through categories

    if (owner && category && itemData) {
      const item = await prisma.item.create({
        data: {
          title: itemData.title,
          description: itemData.description,
          isFree: itemData.isFree,
          city: itemData.city,
          status: itemData.status,
          images: itemData.images,
          ...(itemData.isFeatured !== undefined && { isFeatured: itemData.isFeatured }),
          ownerId: owner.id,
          categoryId: category.id,
        },
      });
      itemCount++;
      console.log(`  ✅ Created item: ${item.title} (${item.isFree ? 'Free' : 'Swap'})`);
    }
  }
  console.log(`  Total: ${itemCount} new items created\n`);

  // 5. Seed Offers
  console.log('💼 Seeding offers...');
  const items = await prisma.item.findMany({
    where: { status: ItemStatus.active },
    take: 3,
  });

  let offerCount = 0;
  if (items.length > 0 && createdUsers.length >= 4 && items[0] && createdUsers[2] && createdUsers[3]) {
    // User 2 makes offer on User 1's item
    const item1Owner = await prisma.item.findUnique({
      where: { id: items[0].id },
      select: { ownerId: true },
    });

    if (item1Owner) {
      await prisma.offer.create({
        data: {
          itemId: items[0].id,
          fromUserId: createdUsers[2].id,
          toUserId: item1Owner.ownerId,
          note: 'Hi! I\'m very interested in this item. Can we arrange pickup?',
          status: OfferStatus.pending,
        },
      });
      offerCount++;

      // User 3 makes offer on User 1's item
      await prisma.offer.create({
        data: {
          itemId: items[0].id,
          fromUserId: createdUsers[3].id,
          toUserId: item1Owner.ownerId,
          note: 'Is this still available? I can pick it up today.',
          status: OfferStatus.pending,
        },
      });
      offerCount++;
    }

    console.log(`  ✅ Created ${offerCount} offers\n`);
  }

  // 6. Seed Favorites
  console.log('⭐ Seeding favorites...');
  let favoriteCount = 0;
  if (items.length > 1 && createdUsers.length >= 3 && items[0] && items[1] && createdUsers[1] && createdUsers[2]) {
    // Check if favorite already exists before creating
    const existing1 = await prisma.favorite.findUnique({
      where: {
        userId_itemId: {
          userId: createdUsers[1].id,
          itemId: items[1].id,
        },
      },
    });

    if (!existing1) {
      await prisma.favorite.create({
        data: {
          userId: createdUsers[1].id,
          itemId: items[1].id,
        },
      });
      favoriteCount++;
    }

    const existing2 = await prisma.favorite.findUnique({
      where: {
        userId_itemId: {
          userId: createdUsers[2].id,
          itemId: items[0].id,
        },
      },
    });

    if (!existing2) {
      await prisma.favorite.create({
        data: {
          userId: createdUsers[2].id,
          itemId: items[0].id,
        },
      });
      favoriteCount++;
    }

    console.log(`  ✅ Created ${favoriteCount} favorites\n`);
  }

  // Summary
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 Seeding Summary:');
  console.log(`   Badges: ${defaultBadges.length}`);
  console.log(`   Categories: ${categoryCount} new`);
  console.log(`   Users: ${createdUsers.length} available`);
  console.log(`   Items: ${itemCount} new`);
  console.log(`   Offers: ${offerCount} new`);
  console.log(`   Favorites: ${favoriteCount} new`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✨ Database seeding completed successfully!\n');
  console.log('📝 Demo User Credentials:');
  console.log('   Admin: admin@mohtaaj.com / Admin@123');
  console.log('   User: john.doe@example.com / User@123');
  console.log('   User: jane.smith@example.com / User@123\n');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
