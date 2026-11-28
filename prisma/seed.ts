import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'demo@lifeos.local';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Seed data already exists for demo@lifeos.local');
    return;
  }

  const passwordHash = await bcrypt.hash('Password123!', 12);

  const user = await prisma.user.create({
    data: {
      email,
      name: 'Aarav Sharma',
      passwordHash,
      profile: {
        create: {
          country: 'IN',
          currency: 'INR',
          timezone: 'Asia/Kolkata',
          phone: '+91 98765 43210',
        },
      },
    },
  });

  const household = await prisma.household.create({
    data: {
      name: 'Sharma Family',
      currency: 'INR',
      members: {
        create: [
          {
            userId: user.id,
            name: 'Aarav Sharma',
            email,
            relation: 'Self',
            role: 'OWNER',
          },
          {
            name: 'Priya Sharma',
            email: 'priya@lifeos.local',
            relation: 'Spouse',
            role: 'ADMIN',
          },
          {
            name: 'Rohan Sharma',
            relation: 'Father',
            role: 'VIEWER',
          },
        ],
      },
    },
    include: { members: true },
  });

  const selfMember = household.members[0];
  const fatherMember = household.members[2];
  const now = new Date();
  const addDays = (days: number) => new Date(now.getTime() + days * 86400000);

  // Documents
  const carInsurance = await prisma.document.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      ownerMemberId: selfMember.id,
      name: 'Honda City Comprehensive Car Insurance',
      category: 'INSURANCE',
      issuer: 'HDFC ERGO',
      issueDate: addDays(-350),
      expiryDate: addDays(15),
      documentNumber: 'POL-9928-4410',
      notes: 'Zero depreciation + roadside assistance included.',
    },
  });

  await prisma.document.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      ownerMemberId: selfMember.id,
      name: 'Indian Passport - Aarav Sharma',
      category: 'IDENTITY',
      issuer: 'Ministry of External Affairs',
      issueDate: addDays(-3470),
      expiryDate: addDays(180),
      notes: 'Renewal needed 6 months before expiry.',
    },
  });

  await prisma.document.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      ownerMemberId: fatherMember.id,
      name: 'Senior Citizen Health Insurance Policy',
      category: 'INSURANCE',
      issuer: 'Star Health',
      issueDate: addDays(-200),
      expiryDate: addDays(165),
      notes: 'Covers ₹10L family floater for parents.',
    },
  });

  // Bills
  const electricityBill = await prisma.bill.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      title: 'BESCOM Electricity Bill',
      category: 'ELECTRICITY',
      provider: 'BESCOM',
      amount: 2450,
      currency: 'INR',
      dueDate: addDays(1),
      frequency: 'MONTHLY',
      status: 'PENDING',
    },
  });

  await prisma.bill.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      title: 'Airtel Fiber Broadband',
      category: 'INTERNET',
      provider: 'Airtel',
      amount: 1179,
      currency: 'INR',
      dueDate: addDays(8),
      frequency: 'MONTHLY',
      status: 'PENDING',
    },
  });

  // Subscriptions
  const netflix = await prisma.subscription.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      serviceName: 'Netflix',
      category: 'STREAMING',
      amount: 649,
      currency: 'INR',
      billingCycle: 'MONTHLY',
      nextBillingDate: addDays(3),
      paymentMethod: 'HDFC Credit Card',
      status: 'ACTIVE',
    },
  });

  await prisma.subscription.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      serviceName: 'Amazon Prime',
      category: 'STREAMING',
      amount: 1499,
      currency: 'INR',
      billingCycle: 'YEARLY',
      nextBillingDate: addDays(75),
      paymentMethod: 'UPI AutoPay',
      status: 'ACTIVE',
    },
  });

  // Asset + Purchase + Warranty
  const laptop = await prisma.asset.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      ownerMemberId: selfMember.id,
      name: 'MacBook Pro 14"',
      category: 'LAPTOP',
      brand: 'Apple',
      model: 'M3 Pro',
      purchaseDate: addDays(-335),
      purchasePrice: 199900,
      currency: 'INR',
      serialNumber: 'C02X1234ABCD',
      maintenanceNotes: 'AppleCare+ active.',
    },
  });

  const purchase = await prisma.purchase.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      productName: 'MacBook Pro 14" M3 Pro',
      brand: 'Apple',
      category: 'ELECTRONICS',
      purchaseDate: addDays(-335),
      amount: 199900,
      currency: 'INR',
      merchant: 'Apple Store India',
      serialNumber: 'C02X1234ABCD',
      assetId: laptop.id,
    },
  });

  const warranty = await prisma.warranty.create({
    data: {
      householdId: household.id,
      createdById: user.id,
      purchaseId: purchase.id,
      assetId: laptop.id,
      productName: 'MacBook Pro 14" Standard Warranty',
      provider: 'Apple India',
      durationMonths: 12,
      expiryDate: addDays(30),
    },
  });

  // Reminders
  await prisma.reminder.createMany({
    data: [
      {
        householdId: household.id,
        createdById: user.id,
        title: 'Renew Car Insurance (HDFC ERGO)',
        dueDate: addDays(15),
        offsetDays: 15,
        documentId: carInsurance.id,
        status: 'PENDING',
      },
      {
        householdId: household.id,
        createdById: user.id,
        title: 'Pay BESCOM Electricity Bill',
        dueDate: addDays(1),
        offsetDays: 1,
        billId: electricityBill.id,
        status: 'PENDING',
      },
      {
        householdId: household.id,
        createdById: user.id,
        title: 'Netflix Subscription Renewal',
        dueDate: addDays(3),
        offsetDays: 3,
        subscriptionId: netflix.id,
        status: 'PENDING',
      },
      {
        householdId: household.id,
        createdById: user.id,
        title: 'Laptop Warranty Expiring Next Month',
        dueDate: addDays(30),
        offsetDays: 30,
        warrantyId: warranty.id,
        status: 'PENDING',
      },
    ],
  });

  await prisma.activityLog.create({
    data: {
      householdId: household.id,
      userId: user.id,
      action: 'SEEDED',
      entityType: 'HOUSEHOLD',
      entityId: household.id,
      summary: 'Initialized Sharma Family workspace with sample records',
    },
  });

  console.log('Seeded demo@lifeos.local (password: Password123!)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
