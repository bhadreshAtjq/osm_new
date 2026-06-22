import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@osm.dev" },
    update: {},
    create: {
      email: "admin@osm.dev",
      password: adminPassword,
      name: "Admin User",
      role: "admin",
    },
  });
  console.log("Admin user created:", admin.email);

  // Create evaluator user
  const evalPassword = await bcrypt.hash("eval123", 10);
  const evaluator = await prisma.user.upsert({
    where: { email: "evaluator@osm.dev" },
    update: {},
    create: {
      email: "evaluator@osm.dev",
      password: evalPassword,
      name: "Evaluator One",
      role: "evaluator",
    },
  });
  console.log("Evaluator user created:", evaluator.email);

  // Create second evaluator
  const eval2Password = await bcrypt.hash("eval123", 10);
  const evaluator2 = await prisma.user.upsert({
    where: { email: "evaluator2@osm.dev" },
    update: {},
    create: {
      email: "evaluator2@osm.dev",
      password: eval2Password,
      name: "Evaluator Two",
      role: "evaluator",
    },
  });
  console.log("Evaluator user created:", evaluator2.email);

  console.log("\n--- Login Credentials ---");
  console.log("Admin:     admin@osm.dev / admin123");
  console.log("Evaluator: evaluator@osm.dev / eval123");
  console.log("Evaluator: evaluator2@osm.dev / eval123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
