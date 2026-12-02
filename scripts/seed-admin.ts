import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import { PrismaClient } from "../generated/prisma/client"
import { adminService } from "../src/modules/admin/admin.service"

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
})

const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
  log: ["error", "warn"],
})

async function seedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminEmail || !adminPassword) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD env vars are required")
    process.exit(1)
  }

  const existing = await prisma.admin.findFirst({
    where: { email: adminEmail },
  })

  if (existing) {
    console.log("[seed] Admin already exists:", existing.email)
    return
  }

  const result = await adminService.bootstrap({
    email: adminEmail,
    password: adminPassword,
    firstName: "Admin",
    lastName: "User",
    phone: "0000000000",
  })

  if (result.isNew) {
    console.log("[seed] Admin account created successfully:", result.admin.email)
  } else {
    console.log("[seed] Admin already exists:", result.admin.email)
  }
}

seedAdmin()
  .catch((err) => {
    console.error("[seed] Failed:", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })