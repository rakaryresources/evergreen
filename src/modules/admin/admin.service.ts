import { prisma } from "@/lib/db"
import { generatePassword } from "@/lib/utils/crypto"
import { authService } from "@/modules/auth/auth.service"
import { authRepository } from "@/modules/auth/auth.repository"
import type { Admin } from "@/generated/prisma/client"

export class AdminRepository {
  async findById(id: string) {
    return prisma.admin.findUnique({ where: { id } })
  }

  async findByUserId(userId: string) {
    return prisma.admin.findFirst({ where: { userId } })
  }

  async findByEmail(email: string) {
    return prisma.admin.findFirst({ where: { email } })
  }

  async create(data: {
    adminCode: string
    firstName: string
    middleName?: string
    lastName: string
    phone: string
    email: string
    isSuperAdmin?: boolean
    userId: string
  }) {
    return prisma.admin.create({ data })
  }
}

export const adminRepository = new AdminRepository()

export class AdminService {
  async bootstrap(params: {
    email: string
    password: string
    firstName: string
    lastName: string
    phone: string
  }) {
    const existing = await adminRepository.findByEmail(params.email)
    if (existing) {
      return { admin: existing, isNew: false }
    }

    const { userId } = await authService.ensureUserWithProfile({
      email: params.email,
      name: `${params.firstName} ${params.lastName}`.trim(),
      role: "super_admin",
    })

    await prisma.account.create({
      data: {
        userId,
        accountId: params.email,
        providerId: "credential",
        password: params.password,
      },
    })

    const admin = await adminRepository.create({
      adminCode: "!001",
      firstName: params.firstName,
      lastName: params.lastName,
      phone: params.phone,
      email: params.email,
      isSuperAdmin: true,
      userId,
    })

    await authService.linkProfileToUser({
      userId,
      role: "super_admin",
      profileId: admin.id,
    })

    return { admin, isNew: true }
  }
}

export const adminService = new AdminService()