import { employeeRepository } from "./employee.repository"
import { authService } from "@/modules/auth/auth.service"
import { prisma } from "@/lib/db"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"
import { generatePassword } from "@/lib/utils/crypto"

export class EmployeeService {
  async createEmployee(params: {
    firstName: string
    middleName?: string
    lastName: string
    email: string
    phone: string
    gender?: string
    title?: string
    dateOfBirth?: string
    bloodGroup?: string
    pincode?: string
    city?: string
    state?: string
    address?: string
    approvedByAdminId: string
    branchId?: string
  }) {
    const { email, phone } = params

    const existingPhone = await employeeRepository.findByPhone(phone)
    if (existingPhone) {
      throw new Error("An employee with this phone already exists")
    }

    const emailCheck = await checkEmailConflict(email, { excludeRole: "employee" })
    if (emailCheck.conflict) {
      throw new Error(formatEmailConflictError(emailCheck.entityType))
    }

    const { userId } = await authService.ensureUserWithProfile({
      email,
      name: `${params.firstName} ${params.lastName}`.trim(),
      role: "employee",
    })

    const parsedDob = params.dateOfBirth ? new Date(params.dateOfBirth) : null

    const employee = await employeeRepository.create({
      firstName: params.firstName,
      middleName: params.middleName,
      lastName: params.lastName,
      email: params.email,
      phone: params.phone,
      gender: params.gender,
      title: params.title,
      dateOfBirth: parsedDob,
      bloodGroup: params.bloodGroup,
      userId,
      approvedByAdminId: params.approvedByAdminId,
      branchId: params.branchId,
      pincode: params.pincode,
      city: params.city,
      state: params.state,
      address: params.address,
    })

    await authService.linkProfileToUser({
      userId,
      role: "employee",
      profileId: employee.id,
    })

    const password = generatePassword()
    await prisma.account.create({
      data: {
        userId,
        accountId: email,
        providerId: "credential",
        password,
      },
    })

    return { employee, credentials: { email, password } }
  }

  async resetPassword(employeeId: string) {
    const employee = await employeeRepository.findById(employeeId)
    if (!employee) throw new Error("Employee not found")
    if (!employee.userId) throw new Error("Employee has no auth account")

    const newPassword = generatePassword()

    await prisma.account.updateMany({
      where: { userId: employee.userId, providerId: "credential" },
      data: { password: newPassword },
    })

    return { credentials: { email: employee.email, password: newPassword } }
  }

  async softDeleteEmployee(id: string) {
    return employeeRepository.softDelete(id)
  }
}

export const employeeService = new EmployeeService()