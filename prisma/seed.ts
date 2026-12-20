import { Prisma, PrismaClient, TransactionSource, ValidationMethod } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database");
}
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function ensureSeedTransaction(data: Prisma.TransactionUncheckedCreateInput) {
  const existing = await prisma.transaction.findFirst({
    where: { userId: data.userId, amount: data.amount, type: data.type, note: data.note ?? null, source: data.source },
    select: { id: true },
  });
  if (!existing) await prisma.transaction.create({ data });
}

const additionalStoreProducts = [
  {
    name: "Machine Learning Certification",
    description: "Certification d'initiation au machine learning.",
    price: 120,
    stock: 10,
    category: "SERVICES",
    images: ["/images/store/store_machine_learning_certification.png"],
  },
  {
    name: "Carte Buvette Code Barres",
    description: "Carte de buvette munie d'un code-barres.",
    price: 10,
    stock: 10,
    category: "OTHER",
    images: ["/images/store/store_carte_buvette_code_barres.png"],
  },
  {
    name: "Single Session Absence Pass",
    description: "Pass pour une session d'absence.",
    price: 15,
    stock: 10,
    category: "TICKETS",
    images: ["/images/store/store_single_session_absence_pass.png"],
  },
  {
    name: "NFC Pendant Necklace",
    description: "Pendentif NFC a porter sur le campus.",
    price: 60,
    stock: 10,
    category: "OTHER",
    images: ["/images/store/store_nfc_pendant_necklace.png"],
  },
  {
    name: "NFC Campus Wristband",
    description: "Bracelet NFC pour le campus.",
    price: 45,
    stock: 10,
    category: "OTHER",
    images: ["/images/store/store_nfc_campus_wristband.png"],
  },
  {
    name: "Smart NFC Ring",
    description: "Bague connectee avec NFC.",
    price: 80,
    stock: 10,
    category: "OTHER",
    images: ["/images/store/store_smart_nfc_ring.png"],
  },
];

async function ensureAdditionalStoreProducts(sellerId: string) {
  for (const productData of additionalStoreProducts) {
    const existing = await prisma.product.findFirst({
      where: { sellerId, name: productData.name },
      select: { id: true },
    });

    if (existing) {
      console.log("Product already exists:", productData.name);
      continue;
    }

    const product = await prisma.product.create({
      data: { ...productData, sellerId },
    });
    console.log("Created product:", product.name);
  }
}

async function seedStoreProductsOnly() {
  const teacher = await prisma.user.findUnique({
    where: { email: "teacher@kartia.test" },
    select: { id: true },
  });
  if (!teacher) {
    throw new Error("The demo teacher is missing. Run the full seed before seeding store products.");
  }

  await ensureAdditionalStoreProducts(teacher.id);
  console.log("Store product seeding completed!");
}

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

  // Create vendor account for the seeded campus merchant
  const vendorPassword = await bcrypt.hash("vendor123", 12);
  const vendor = await prisma.user.upsert({
    where: { email: "cafe@campus.ma" },
    update: {},
    create: { email: "cafe@campus.ma", name: "Campus Cafe Vendor", password: vendorPassword, role: "VENDOR" },
  });
  console.log("Created vendor:", vendor.email);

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
      schoolLevel: "HIGH",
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
      schoolLevel: "HIGH",
    },
  });
  console.log("Created student:", student2.email);

  // Create UserLevelConfig for Bronze/Silver/Gold
  await prisma.userLevelConfig.upsert({
    where: { level: "BRONZE" },
    update: {},
    create: {
      level: "BRONZE",
      minMeritScore: 0,
      maxMeritScore: 999,
      perks: { badgeColor: "#CD7F32", prioritySupport: false },
      badgeUrl: "/badges/bronze.png",
    },
  });
  await prisma.userLevelConfig.upsert({
    where: { level: "SILVER" },
    update: {},
    create: {
      level: "SILVER",
      minMeritScore: 1000,
      maxMeritScore: 4999,
      perks: { badgeColor: "#C0C0C0", prioritySupport: true, storeDiscount: 0.05 },
      badgeUrl: "/badges/silver.png",
    },
  });
  await prisma.userLevelConfig.upsert({
    where: { level: "GOLD" },
    update: {},
    create: {
      level: "GOLD",
      minMeritScore: 5000,
      maxMeritScore: null,
      perks: { badgeColor: "#FFD700", prioritySupport: true, storeDiscount: 0.10, exclusiveAccess: true },
      badgeUrl: "/badges/gold.png",
    },
  });
  console.log("Created user level configs");

  // Create Rules for attendance and academic
  const presenceRule = await prisma.rule.upsert({
    where: { id: "rule-presence" },
    update: {},
    create: {
      id: "rule-presence",
      name: "Daily Presence",
      description: "Points for being present in class",
      eventType: "PRESENCE_ON_TIME",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: 10,
      isActive: true,
    },
  });

  const late5Rule = await prisma.rule.upsert({
    where: { id: "rule-late5" },
    update: {},
    create: {
      id: "rule-late5",
      name: "Late 5-10 min",
      description: "Small penalty for being slightly late",
      eventType: "LATE_5_10",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: -2,
      isActive: true,
    },
  });

  const late11Rule = await prisma.rule.upsert({
    where: { id: "rule-late11" },
    update: {},
    create: {
      id: "rule-late11",
      name: "Late 11-20 min",
      description: "Penalty for being late",
      eventType: "LATE_11_20",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: -5,
      isActive: true,
    },
  });

  const late21Rule = await prisma.rule.upsert({
    where: { id: "rule-late21" },
    update: {},
    create: {
      id: "rule-late21",
      name: "Late 21-30 min",
      description: "Larger penalty for being very late",
      eventType: "LATE_21_30",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: -10,
      isActive: true,
    },
  });

  const absenceRule = await prisma.rule.upsert({
    where: { id: "rule-absence" },
    update: {},
    create: {
      id: "rule-absence",
      name: "Absence",
      description: "Penalty for unexcused absence",
      eventType: "ABSENCE",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: -20,
      isActive: true,
    },
  });

  const gradeExcellentRule = await prisma.rule.upsert({
    where: { id: "rule-grade-excellent" },
    update: {},
    create: {
      id: "rule-grade-excellent",
      name: "Excellent Grade",
      description: "Reward for excellent academic performance",
      eventType: "GRADE_EXCELLENT",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: 50,
      isActive: true,
    },
  });

  const gradeGoodRule = await prisma.rule.upsert({
    where: { id: "rule-grade-good" },
    update: {},
    create: {
      id: "rule-grade-good",
      name: "Good Grade",
      description: "Reward for good academic performance",
      eventType: "GRADE_GOOD",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: 25,
      isActive: true,
    },
  });

  const projectRule = await prisma.rule.upsert({
    where: { id: "rule-project" },
    update: {},
    create: {
      id: "rule-project",
      name: "Project Completed",
      description: "Reward for completing a project",
      eventType: "PROJECT_COMPLETED",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: 30,
      isActive: true,
    },
  });

  const positiveBehaviorRule = await prisma.rule.upsert({
    where: { id: "rule-positive-behavior" },
    update: {},
    create: {
      id: "rule-positive-behavior",
      name: "Positive Behavior",
      description: "Reward for positive behavior",
      eventType: "POSITIVE_BEHAVIOR",
      hierarchy: "TEACHER_COURSE",
      teacherId: teacher.id,
      createdById: teacher.id,
      points: 15,
      isActive: true,
    },
  });

  console.log("Created rules");

  // Create RuleBudgets for teacher
  await prisma.ruleBudget.upsert({
    where: { ruleId_teacherId: { ruleId: presenceRule.id, teacherId: teacher.id } },
    update: {},
    create: {
      ruleId: presenceRule.id,
      teacherId: teacher.id,
      dailyCap: 500,
      weeklyCap: 2000,
      monthlyCap: 5000,
    },
  });
  console.log("Created rule budgets");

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
    { userId: student1.id, amount: 10, type: "PRESENCE", note: "Daily presence", source: TransactionSource.PRESENCE, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
    { userId: student1.id, amount: 20, type: "ACADEMIC_RESULT", note: "Math exam: 18/20", source: TransactionSource.ACADEMIC_RESULT, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
    { userId: student1.id, amount: 50, type: "SCHOOL_ACTIVITY", note: "Science project completed", source: TransactionSource.SCHOOL_ACTIVITY, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
    { userId: student1.id, amount: -5, type: "VENDOR_PAYMENT", note: "Bus ticket", source: TransactionSource.VENDOR_PAYMENT },
    { userId: student1.id, amount: -3, type: "VENDOR_PAYMENT", note: "Chocolate bar", source: TransactionSource.VENDOR_PAYMENT },
    { userId: student1.id, amount: -2, type: "STORE_PURCHASE", note: "Notebook", source: TransactionSource.STORE_PURCHASE },
  ];

  for (const tx of transactions) {
    await ensureSeedTransaction(tx);
  }
  console.log("Created transactions for Alice");

  // Create some transactions for Bob
  const bobTransactions = [
    { userId: student2.id, amount: 10, type: "PRESENCE", note: "Daily presence", source: TransactionSource.PRESENCE, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
    { userId: student2.id, amount: 15, type: "ACADEMIC_RESULT", note: "English quiz: 15/20", source: TransactionSource.ACADEMIC_RESULT, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
    { userId: student2.id, amount: -5, type: "VENDOR_PAYMENT", note: "Bus ticket", source: TransactionSource.VENDOR_PAYMENT },
    { userId: student2.id, amount: 10, type: "PRESENCE", note: "Daily presence", source: TransactionSource.PRESENCE, validatorId: teacher.id, validationMethod: ValidationMethod.TEACHER_MANUAL },
  ];

  for (const tx of bobTransactions) {
    await ensureSeedTransaction(tx);
  }
  console.log("Created transactions for Bob");

  // Create sample products
  const product1 = await prisma.product.findFirst({ where: { sellerId: teacher.id, name: "School Notebook" } }) ?? await prisma.product.create({ data: {
      name: "School Notebook",
      description: "A5 lined notebook, 100 pages",
      price: 15,
      stock: 50,
      sellerId: teacher.id,
      category: "BOOKS",
    } });
  console.log("Created product:", product1.name);

  const product2 = await prisma.product.findFirst({ where: { sellerId: teacher.id, name: "Pen Set" } }) ?? await prisma.product.create({ data: {
      name: "Pen Set",
      description: "Pack of 5 blue pens",
      price: 8,
      stock: 30,
      sellerId: teacher.id,
      category: "BOOKS",
    } });
  console.log("Created product:", product2.name);

  const product3 = await prisma.product.findFirst({ where: { sellerId: teacher.id, name: "Water Bottle" } }) ?? await prisma.product.create({ data: {
      name: "Water Bottle",
      description: "500ml stainless steel bottle",
      price: 25,
      stock: 20,
      sellerId: teacher.id,
      category: "OTHER",
    } });
  console.log("Created product:", product3.name);

    await ensureAdditionalStoreProducts(teacher.id);

  // Create sample certificates
  if (!(await prisma.certificate.findFirst({ where: { userId: student1.id, title: "Mathematics Excellence Award" }, select: { id: true } }))) await prisma.certificate.create({ data: {
      userId: student1.id,
      title: "Mathematics Excellence Award",
      fileUrl: "/certificates/math-excellence.pdf",
      points: 100,
      verified: true,
      issuedBy: "teacher",
      issuerId: teacher.id,
      digitalSig: "sig_math_001",
    } });
  console.log("Created certificate for Alice");

  if (!(await prisma.certificate.findFirst({ where: { userId: student2.id, title: "English Speaking Champion" }, select: { id: true } }))) await prisma.certificate.create({ data: {
      userId: student2.id,
      title: "English Speaking Champion",
      fileUrl: "/certificates/english-champion.pdf",
      points: 80,
      verified: true,
      issuedBy: "teacher",
      issuerId: teacher.id,
      digitalSig: "sig_eng_001",
    } });
  console.log("Created certificate for Bob");

  // Create Company
  const company = await prisma.company.upsert({
    where: { id: "company-techcorp" },
    update: {},
    create: {
      id: "company-techcorp",
      name: "TechCorp Morocco",
      description: "Leading technology company offering internships and challenges",
      website: "https://techcorp.ma",
      logoUrl: "/logos/techcorp.png",
      contactEmail: "hr@techcorp.ma",
      isActive: true,
      createdById: admin.id,
    },
  });
  console.log("Created company:", company.name);

  // Create CompanyEvent
  const hackathon = await prisma.companyEvent.upsert({
    where: { id: "event-hackathon-2025" },
    update: {},
    create: {
      id: "event-hackathon-2025",
      companyId: company.id,
      title: "TechCorp Hackathon 2025",
      description: "Annual hackathon for university students",
      eventType: "HACKATHON",
      startDate: new Date("2025-03-15"),
      endDate: new Date("2025-03-17"),
      maxParticipants: 100,
      targetAudience: "UNIVERSITY",
      status: "PUBLISHED",
      prizePool: { "1st": { points: 2000, realPrize: "MacBook Pro" }, "2nd": { points: 1000, realPrize: "iPad" }, "3rd": { points: 500, realPrize: "AirPods" }, participants: { points: 100 } },
      budgetMAD: 50000,
    },
  });
  console.log("Created company event:", hackathon.title);

  // Create JobOffer
  await prisma.jobOffer.upsert({
    where: { id: "job-internship-dev" },
    update: {},
    create: {
      id: "job-internship-dev",
      companyId: company.id,
      title: "Full Stack Developer Intern",
      description: "6-month internship working on real projects",
      type: "INTERNSHIP",
      location: "Casablanca",
      remote: false,
      salaryMin: 3000,
      salaryMax: 5000,
      requirements: "React, Node.js, TypeScript, PostgreSQL",
      isActive: true,
    },
  });
  console.log("Created job offer");

  // Create Season
  const seedNow = new Date();
  const academicStartYear = seedNow.getMonth() >= 8 ? seedNow.getFullYear() : seedNow.getFullYear() - 1;
  const academicStart = new Date(academicStartYear, 8, 1);
  const academicEnd = new Date(academicStartYear + 1, 7, 31, 23, 59, 59, 999);
  const academicName = `Academic Year ${academicStartYear}-${String(academicStartYear + 1).slice(-2)}`;
  const season = await prisma.season.upsert({
    where: { id: "season-2024-2025" },
    update: { name: academicName, startDate: academicStart, endDate: academicEnd, isActive: true },
    create: {
      id: "season-2024-2025",
      name: academicName,
      description: "Main academic season with missions and rewards",
      startDate: academicStart,
      endDate: academicEnd,
      rewards: { milestones: { 1000: { badge: "bronze" }, 5000: { badge: "silver" }, 10000: { badge: "gold" } } },
      isActive: true,
    },
  });
  console.log("Created season:", season.name);

  // Create Missions
  const dailyAttendance = await prisma.mission.upsert({
    where: { id: "mission-daily-attendance" },
    update: { title: "Perfect Week", description: "Attend class on five different days this week", requirements: { type: "ATTENDANCE", count: 5, period: "WEEK", status: "PRESENT" }, isActive: true },
    create: {
      id: "mission-daily-attendance",
      seasonId: season.id,
      title: "Perfect Week",
      description: "Attend all classes for 5 consecutive days",
      type: "WEEKLY",
      requirements: { type: "ATTENDANCE", count: 5, period: "WEEK", status: "PRESENT" },
      rewardPoints: 100,
      rewardMerit: 50,
      isActive: true,
    },
  });

  const monthlyStreak = await prisma.mission.upsert({
    where: { id: "mission-monthly-streak" },
    update: { title: "Monthly Champion", description: "Attend on 20 school days this month", requirements: { type: "ATTENDANCE", count: 20, period: "MONTH", status: "PRESENT" }, isActive: true },
    create: {
      id: "mission-monthly-streak",
      seasonId: season.id,
      title: "Monthly Champion",
      description: "Attend on 20 school days this month",
      type: "SEASONAL",
      requirements: { type: "ATTENDANCE", count: 20, period: "MONTH", status: "PRESENT" },
      rewardPoints: 500,
      rewardMerit: 200,
      isActive: true,
    },
  });

  const projectMission = await prisma.mission.upsert({
    where: { id: "mission-project-complete" },
    update: {},
    create: {
      id: "mission-project-complete",
      seasonId: season.id,
      title: "Project Master",
      description: "Complete 3 school projects",
      type: "SEASONAL",
      requirements: { type: "PROJECT_COMPLETED", count: 3 },
      rewardPoints: 300,
      rewardMerit: 150,
      isActive: true,
    },
  });
  console.log("Created missions");

  // Create Streaks for students
  await prisma.streak.upsert({
    where: { userId: student1.id },
    update: {},
    create: {
      userId: student1.id,
      currentStreak: 7,
      longestStreak: 14,
      lastActivityDate: new Date(),
      streakType: "ATTENDANCE",
    },
  });

  await prisma.streak.upsert({
    where: { userId: student2.id },
    update: {},
    create: {
      userId: student2.id,
      currentStreak: 3,
      longestStreak: 10,
      lastActivityDate: new Date(),
      streakType: "ATTENDANCE",
    },
  });
  console.log("Created streaks");

  // Create UserMissions for students
  await prisma.userMission.upsert({
    where: { userId_missionId: { userId: student1.id, missionId: dailyAttendance.id } },
    update: {},
    create: {
      userId: student1.id,
      missionId: dailyAttendance.id,
      progress: { current: 3, target: 5 },
      completed: false,
    },
  });

  await prisma.userMission.upsert({
    where: { userId_missionId: { userId: student2.id, missionId: dailyAttendance.id } },
    update: {},
    create: {
      userId: student2.id,
      missionId: dailyAttendance.id,
      progress: { current: 2, target: 5 },
      completed: false,
    },
  });
  console.log("Created user missions");

  // Create AccessPoints
  await prisma.accessPoint.upsert({
    where: { id: "access-main-door" },
    update: {},
    create: {
      id: "access-main-door",
      name: "Main Entrance",
      type: "DOOR",
      location: "Building A - Ground Floor",
      readerId: "READER_001",
      isActive: true,
      requiredRole: "STUDENT",
      metadata: { hours: "07:00-20:00", maxCapacity: 200 },
    },
  });

  await prisma.accessPoint.upsert({
    where: { id: "access-library" },
    update: {},
    create: {
      id: "access-library",
      name: "Library Access",
      type: "LIBRARY",
      location: "Building B - 1st Floor",
      readerId: "READER_002",
      isActive: true,
      requiredRole: "STUDENT",
      metadata: { hours: "08:00-22:00", maxCapacity: 100 },
    },
  });

  await prisma.accessPoint.upsert({
    where: { id: "access-cafeteria" },
    update: {},
    create: {
      id: "access-cafeteria",
      name: "Cafeteria",
      type: "CAFETERIA",
      location: "Building C - Ground Floor",
      readerId: "READER_003",
      isActive: true,
      requiredRole: "STUDENT",
      metadata: { hours: "11:00-14:00", maxCapacity: 150 },
    },
  });
  console.log("Created access points");

  // Create MerchantPartner
  const merchant = await prisma.merchantPartner.upsert({
    where: { id: "merchant-campus-cafe" },
    update: { ownerId: vendor.id },
    create: {
      id: "merchant-campus-cafe",
      ownerId: vendor.id,
      name: "Campus Cafe",
      category: "CAFE",
      description: "Coffee and snacks on campus",
      contactEmail: "cafe@campus.ma",
      phone: "+212 5 22 00 00 00",
      address: "Campus Building C",
      commissionRate: 0.10,
      monthlyFee: 0,
      isActive: true,
      qrCode: "merchant_qr_campus_cafe",
    },
  });
  console.log("Created merchant partner:", merchant.name);

  console.log("Seeding completed!");
}

const seedOperation = process.argv.includes("--store-products-only")
  ? seedStoreProductsOnly()
  : main();

seedOperation
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
