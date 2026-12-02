import { prisma } from "@/lib/db"
import type { Patient } from "@/generated/prisma/client"
import { calculateAgeFromDob } from "@/lib/utils/age"
import { generateUniqueCode, PREFIX_PATIENT } from "@/lib/id-generator"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"

export class PatientRepository {
  async findById(id: string) {
    return prisma.patient.findUnique({
      where: { id },
      include: {
        familyMembers: {
          select: {
            id: true,
            role: true,
            family: { select: { id: true, familyCode: true, displayName: true } },
          },
        },
      },
    })
  }

  async findByPhone(phone: string) {
    return prisma.patient.findFirst({ where: { phone, deletedAt: null } })
  }

  async findByEmail(email: string) {
    return prisma.patient.findFirst({ where: { email, deletedAt: null } })
  }

  async findByUserId(userId: string) {
    return prisma.patient.findFirst({ where: { userId, deletedAt: null } })
  }

  async create(data: {
    firstName: string
    middleName?: string
    lastName: string
    phone: string
    email: string
    dateOfBirth?: Date
    gender?: string
    addressLine1?: string
    addressLine2?: string
    city?: string
    state?: string
    postalCode?: string
    userId?: string
    registeredById?: string
  }) {
    const patientCode = await generateUniqueCode(
      PREFIX_PATIENT,
      (code) => prisma.patient.findUnique({ where: { patientCode: code } }),
    )

    const validGenders = ["MALE", "FEMALE", "OTHER", "UNKNOWN"] as const
    const safeGender = validGenders.includes(data.gender as any)
      ? (data.gender as typeof validGenders[number])
      : "UNKNOWN"

    return prisma.patient.create({
      data: {
        patientCode,
        firstName: data.firstName,
        middleName: data.middleName ?? null,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
        dateOfBirth: data.dateOfBirth ?? null,
        age: calculateAgeFromDob(data.dateOfBirth ?? null),
        gender: safeGender,
        addressLine1: data.addressLine1 ?? null,
        addressLine2: data.addressLine2 ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        postalCode: data.postalCode ?? null,
        userId: data.userId ?? null,
        registeredById: data.registeredById ?? null,
      },
    })
  }

  async update(id: string, data: Partial<Patient>) {
    return prisma.patient.update({ where: { id }, data })
  }

  async softDelete(id: string) {
    return prisma.patient.update({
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
              { firstName: { contains: search, mode: "insensitive" as const } },
              { lastName: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search } },
              { patientCode: { contains: search } },
            ],
          }
        : {}),
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.patient.count({ where }),
    ])

    return { patients, total, page, limit, totalPages: Math.ceil(total / limit) }
  }
}

export const patientRepository = new PatientRepository()