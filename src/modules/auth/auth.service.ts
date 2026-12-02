import { authRepository } from "./auth.repository"
import { prisma } from "@/lib/db"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"
import type { AppRole } from "@/lib/auth/rbac"

export class AuthService {
  async ensureUserWithProfile(params: {
    email: string
    name?: string
    role: AppRole
    image?: string
  }): Promise<{ userId: string; isNew: boolean }> {
    const { email, name, role, image } = params

    const existingUser = await authRepository.findUserByEmail(email)
    if (existingUser) {
      return { userId: existingUser.id, isNew: false }
    }

    const newUser = await authRepository.createUser({
      email,
      name,
      image,
      emailVerified: true,
    })

    return { userId: newUser.id, isNew: true }
  }

  async linkProfileToUser(params: {
    userId: string
    role: AppRole
    profileId: string
  }): Promise<void> {
    const { userId, role, profileId } = params

    switch (role) {
      case "super_admin":
      case "admin":
        await prisma.admin.update({ where: { id: profileId }, data: { userId } })
        break
      case "employee":
        await prisma.employee.update({ where: { id: profileId }, data: { userId } })
        break
      case "patient":
        await prisma.patient.update({ where: { id: profileId }, data: { userId } })
        break
      case "business":
        await prisma.business.update({ where: { id: profileId }, data: { userId } })
        break
    }
  }

  async createUserWithProfile(params: {
    email: string
    name: string
    role: AppRole
  }): Promise<{ userId: string; profileId: string }> {
    const { email, name, role } = params

    const emailCheck = await checkEmailConflict(email, { excludeRole: role })
    if (emailCheck.conflict) {
      throw new Error(formatEmailConflictError(emailCheck.entityType))
    }

    const { userId } = await this.ensureUserWithProfile({ email, name, role })

    return { userId, profileId: "" }
  }
}

export const authService = new AuthService()