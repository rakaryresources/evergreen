import { prisma } from "@/lib/db"
import { calculateAgeFromDob } from "@/lib/utils/age"
import { generateUniqueCode, PREFIX_EMPLOYEE } from "@/lib/id-generator"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"

export class EmployeeRepository {
  async findById(id: string) {
    return prisma.employee.findUnique({
      where: { id },
      include: { address: true },
    })
  }

  async findByEmail(email: string) {
    return prisma.employee.findUnique({ where: { email } })
  }

  async findByPhone(phone: string) {
    return prisma.employee.findUnique({ where: { phone } })
  }

  async findByUserId(userId: string) {
    return prisma.employee.findFirst({ where: { userId, deletedAt: null } })
  }

  async create(data: {
    firstName: string
    middleName?: string
    lastName: string
    email: string
    phone: string
    gender?: string
    title?: string
    dateOfBirth?: Date | null
    bloodGroup?: string
    userId: string
    approvedByAdminId: string
    branchId?: string
    pincode?: string
    city?: string
    state?: string
    address?: string
  }) {
    const employeeCode = await generateUniqueCode(
      PREFIX_EMPLOYEE ?? "EMP",
      (code) => prisma.employee.findUnique({ where: { employeeCode: code } }),
    )

    return prisma.$transaction(async (tx) => {
      const employee = await tx.employee.create({
        data: {
          employeeCode,
          firstName: data.firstName,
          middleName: data.middleName ?? null,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          gender: (data.gender as any) ?? "UNKNOWN",
          title: data.title ?? null,
          dateOfBirth: data.dateOfBirth ?? null,
          age: calculateAgeFromDob(data.dateOfBirth ?? null),
          bloodGroup: data.bloodGroup ?? null,
          userId: data.userId,
          status: "ACTIVE",
          approvedByAdminId: data.approvedByAdminId,
          approvedAt: new Date(),
          branchId: data.branchId ?? null,
        },
      })

      if (data.pincode || data.city || data.state || data.address) {
        await tx.employeeAddress.create({
          data: {
            employeeId: employee.id,
            pincode: data.pincode ?? null,
            city: data.city ?? null,
            state: data.state ?? null,
            address: data.address ?? null,
          },
        })
      }

      return employee
    })
  }

  async update(id: string, data: Record<string, any>) {
    return prisma.employee.update({ where: { id }, data })
  }

  async softDelete(id: string) {
    return prisma.employee.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }

  async list(params?: {
    search?: string
    page?: number
    limit?: number
    branchId?: string
    status?: string
  }) {
    const { search, page = 1, limit = 20, branchId, status } = params ?? {}
    const skip = (page - 1) * limit

    const where = {
      deletedAt: null,
      ...(branchId ? { branchId } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: "insensitive" as const } },
              { lastName: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search } },
              { employeeCode: { contains: search } },
            ],
          }
        : {}),
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.employee.count({ where }),
    ])

    return { employees, total, page, limit, totalPages: Math.ceil(total / limit) }
  }
}

export const employeeRepository = new EmployeeRepository()