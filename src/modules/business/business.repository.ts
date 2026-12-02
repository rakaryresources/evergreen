import { prisma } from "@/lib/db"
import { generateUniqueCode, PREFIX_BUSINESS } from "@/lib/id-generator"
import type { Business } from "@/generated/prisma/client"

export class BusinessRepository {
  async findById(id: string) {
    return prisma.business.findUnique({ where: { id } })
  }

  async findByUserId(userId: string) {
    return prisma.business.findFirst({ where: { userId, deletedAt: null } })
  }

  async create(data: {
    name: string
    type?: string
    gstNumber?: string
    contactPersonName?: string
    contactPhone?: string
    contactEmail: string
    billingAddress1?: string
    billingAddress2?: string
    city?: string
    state?: string
    postalCode?: string
    creditLimit?: number
    createdByEmployeeId?: string
    userId?: string
  }) {
    const businessCode = await generateUniqueCode(
      PREFIX_BUSINESS,
      (code) => prisma.business.findUnique({ where: { businessCode: code } }),
    )

    return prisma.business.create({
      data: {
        businessCode,
        name: data.name,
        type: (data.type as any) ?? "CORPORATE",
        gstNumber: data.gstNumber ?? null,
        contactPersonName: data.contactPersonName ?? null,
        contactPhone: data.contactPhone ?? null,
        contactEmail: data.contactEmail,
        billingAddress1: data.billingAddress1 ?? null,
        billingAddress2: data.billingAddress2 ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        postalCode: data.postalCode ?? null,
        creditLimit: data.creditLimit ?? 0,
        createdByEmployeeId: data.createdByEmployeeId ?? null,
        userId: data.userId ?? null,
      },
    })
  }

  async update(id: string, data: Partial<Business>) {
    return prisma.business.update({ where: { id }, data })
  }

  async softDelete(id: string) {
    return prisma.business.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }

  async list(params?: {
    search?: string
    page?: number
    limit?: number
  }) {
    const { search, page = 1, limit = 20 } = params ?? {}
    const skip = (page - 1) * limit

    const where = {
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { contactEmail: { contains: search, mode: "insensitive" as const } },
              { businessCode: { contains: search } },
            ],
          }
        : {}),
    }

    const [businesses, total] = await Promise.all([
      prisma.business.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.business.count({ where }),
    ])

    return { businesses, total, page, limit, totalPages: Math.ceil(total / limit) }
  }
}

export const businessRepository = new BusinessRepository()