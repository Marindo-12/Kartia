import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import pg from "pg";

const connectionString = "postgresql://kartia:kartia@localhost:5433/kartia";
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@kartia.test" },
    update: {},
    create: {
      email: "admin@kartia.test",
      name: "Admin User",
      password: adminPassword,
      role: "ADMIN",
    },
  });
  console.log("Created admin:", admin.email);

  // Create teacher user
  const teacherPassword = await bcrypt.hash("teacher123", 12);
  const teacher = await prisma.user.upsert({
    where: { email: "teacher@kartia.test" },
    update: {},
    create: {
      email: "teacher@kartia.test",
      name: "Teacher User",
      password: teacherPassword,
      role: "TEACHER",
    },
  });
  console.log("Created teacher:", teacher.email);

  // Create student users
  const studentPassword = await bcrypt.hash("password123", 12);
  const student1 = await prisma.user.upsert({
    where: { email: "student@kartia.test" },
    update: {},
    create: {
      email: "student@kartia.test",
      name: "Alice Student",
      password: studentPassword,
      role: "STUDENT",
    },
  });
  console.log("Created student:", student1.email);

  const student2 = await prisma.user.upsert({
    where: { email: "bob@kartia.test" },
    update: {},
    create: {
      email: "bob@kartia.test",
      name: "Bob Student",
      password: studentPassword,
      role: "STUDENT",
    },
  });
  console.log("Created student:", student2.email);

  // Create NFC cards for students
  await prisma.card.upsert({
    where: { uid: "04A2B3C4D5E6F7" },
    update: {},
    create: {
      uid: "04A2B3C4D5E6F7",
      userId: student1.id,
      design: "a",
    },
  });
  console.log("Created card for Alice");

  await prisma.card.upsert({
    where: { uid: "04B3C4D5E6F7A8" },
    update: {},
    create: {
      uid: "04B3C4D5E6F7A8",
      userId: student2.id,
      design: "b",
    },
  });
  console.log("Created card for Bob");

  // Create some transactions for Alice
  const transactions = [
    { userId: student1.id, amount: 10, type: "PRESENCE", note: "Daily presence" },
    { userId: student1.id, amount: 20, type: "NOTE", note: "Math exam: 18/20" },
    { userId: student1.id, amount: 50, type: "PROJET", note: "Science project completed" },
    { userId: student1.id, amount: -5, type: "BUS", note: "Bus ticket" },
    { userId: student1.id, amount: -3, type: "BUVETTE", note: "Chocolate bar" },
    { userId: student1.id, amount: 10, type: "PRESENCE", note: "Daily presence" },
    { userId: student1.id, amount: -2, type: "STORE", note: "Notebook" },
  ];

  for (const tx of transactions) {
    await prisma.transaction.create({ data: tx });
  }
  console.log("Created transactions for Alice");

  // Create some transactions for Bob
  const bobTransactions = [
    { userId: student2.id, amount: 10, type: "PRESENCE", note: "Daily presence" },
    { userId: student2.id, amount: 15, type: "NOTE", note: "English quiz: 15/20" },
    { userId: student2.id, amount: -5, type: "BUS", note: "Bus ticket" },
    { userId: student2.id, amount: 10, type: "PRESENCE", note: "Daily presence" },
  ];

  for (const tx of bobTransactions) {
    await prisma.transaction.create({ data: tx });
  }
  console.log("Created transactions for Bob");

  // Create sample products
  const product1 = await prisma.product.create({
    data: {
      name: "School Notebook",
      description: "A5 lined notebook, 100 pages",
      price: 15,
      stock: 50,
      sellerId: teacher.id,
    },
  });
  console.log("Created product:", product1.name);

  const product2 = await prisma.product.create({
    data: {
      name: "Pen Set",
      description: "Pack of 5 blue pens",
      price: 8,
      stock: 30,
      sellerId: teacher.id,
    },
  });
  console.log("Created product:", product2.name);

  const product3 = await prisma.product.create({
    data: {
      name: "Water Bottle",
      description: "500ml stainless steel bottle",
      price: 25,
      stock: 20,
      sellerId: teacher.id,
    },
  });
  console.log("Created product:", product3.name);

  console.log("Seeding completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });