import bcrypt from "bcryptjs";
import prisma, { pool } from "./index.js";

async function main() {
  const adminPass = await bcrypt.hash("admin123", 10);
  const staffPass = await bcrypt.hash("staff123", 10);

  const department = await prisma.department.upsert({
    where: { name: "IT Department" },
    update: {},
    create: { name: "IT Department", description: "Information Technology" },
  });

  const category = await prisma.assetCategory.upsert({
    where: { name: "IT Equipment" },
    update: {},
    create: { name: "IT Equipment", description: "Computers, printers, and IT devices" },
  });

  for (const loc of [
    { name: "IT Store", description: "Central IT storage" },
    { name: "Finance Office", description: "Finance department" },
    { name: "Reception", description: "Main reception area" },
  ]) {
    await prisma.location.upsert({
      where: { name: loc.name },
      update: {},
      create: loc,
    });
  }

  await prisma.user.upsert({
    where: { email: "admin@test.com" },
    update: {},
    create: {
      firstName: "System",
      lastName: "Admin",
      email: "admin@test.com",
      password: adminPass,
      role: "ADMIN",
      departmentId: department.id,
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: "staff@test.com" },
    update: {},
    create: {
      firstName: "John",
      lastName: "Doe",
      email: "staff@test.com",
      password: staffPass,
      role: "STAFF",
      departmentId: department.id,
    },
  });

  const laptop = await prisma.asset.upsert({
    where: { assetTag: "AST-001" },
    update: {},
    create: {
      assetTag: "AST-001",
      name: "Dell Laptop",
      description: "Office laptop for daily use",
      categoryId: category.id,
      departmentId: department.id,
      status: "AVAILABLE",
    },
  });

  await prisma.asset.upsert({
    where: { assetTag: "AST-002" },
    update: {},
    create: {
      assetTag: "AST-002",
      name: "HP Printer",
      description: "Department printer",
      categoryId: category.id,
      departmentId: department.id,
      status: "AVAILABLE",
    },
  });

  const allocation = await prisma.assetAllocation.upsert({
    where: { id: "seed-allocation-001" },
    update: {},
    create: {
      id: "seed-allocation-001",
      assetId: laptop.id,
      userId: staff.id,
      notes: "Assigned for daily office work",
    },
  });

  await prisma.asset.update({
    where: { id: laptop.id },
    data: { status: "ASSIGNED" },
  });

  await prisma.maintenanceRecord.upsert({
    where: { id: "seed-maintenance-001" },
    update: {},
    create: {
      id: "seed-maintenance-001",
      assetId: laptop.id,
      reportedById: staff.id,
      issue: "Battery not holding charge",
      description: "Laptop battery drains within 30 minutes of unplugging",
      status: "REPORTED",
    },
  });

  await prisma.asset.update({
    where: { id: laptop.id },
    data: { status: "ASSIGNED" },
  });

  console.log("Seed completed");
  console.log("Admin: admin@test.com / admin123");
  console.log("Staff: staff@test.com / staff123");
  console.log(`Staff user id: ${staff.id}`);
  console.log(`Sample allocation id: ${allocation.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
