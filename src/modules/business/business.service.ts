import { businessRepository } from "./business.repository"
import { authService } from "@/modules/auth/auth.service"
import { prisma } from "@/lib/db"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"

export class BusinessService {
  async createBusiness(params: {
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
  }) {
    const emailCheck = await checkEmailConflict(params.contactEmail, { excludeRole: "business" })
    if (emailCheck.conflict) {
      throw new Error(formatEmailConflictError(emailCheck.entityType))
    }

    const { userId } = await authService.ensureUserWithProfile({
      email: params.contactEmail,
      name: params.name,
      role: "business",
    })

    const business = await businessRepository.create({
      ...params,
      userId,
    })

    await authService.linkProfileToUser({
      userId,
      role: "business",
      profileId: business.id,
    })

    return business
  }
}

export const businessService = new BusinessService()