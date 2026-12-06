import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

beforeAll(async () => {
  // Ensure DB is connected before running any tests
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});