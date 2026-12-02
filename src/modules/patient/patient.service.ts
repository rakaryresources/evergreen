import { patientRepository } from "./patient.repository"
import { authService } from "@/modules/auth/auth.service"
import { prisma } from "@/lib/db"
import { checkEmailConflict, formatEmailConflictError } from "@/lib/auth/email-conflict"

export class PatientService {
  async onboardPatient(params: {
    firstName: string
    middleName?: string
    lastName: string
    phone?: string
    email: string
    dateOfBirth?: string
    gender?: string
    addressLine1?: string
    addressLine2?: string
    city?: string
    state?: string
    postalCode?: string
    registeredById?: string
  }) {
    const { email, ...rest } = params

    const emailCheck = await checkEmailConflict(email, { excludeRole: "patient" })
    if (emailCheck.conflict) {
      throw new Error(formatEmailConflictError(emailCheck.entityType))
    }

    const { userId } = await authService.ensureUserWithProfile({
      email,
      name: `${params.firstName} ${params.lastName}`.trim(),
      role: "patient",
    })

    const parsedDob = params.dateOfBirth ? new Date(params.dateOfBirth) : null

    const patient = await patientRepository.create({
      firstName: params.firstName,
      middleName: params.middleName,
      lastName: params.lastName,
      phone: params.phone ?? "",
      email: params.email,
      dateOfBirth: parsedDob ?? undefined,
      gender: params.gender,
      addressLine1: params.addressLine1,
      addressLine2: params.addressLine2,
      city: params.city,
      state: params.state,
      postalCode: params.postalCode,
      userId,
      registeredById: params.registeredById,
    })

    await authService.linkProfileToUser({
      userId,
      role: "patient",
      profileId: patient.id,
    })

    return { patient, userId }
  }

  async updatePatient(id: string, data: Record<string, any>) {
    return patientRepository.update(id, data)
  }

  async softDeletePatient(id: string, authUserId?: string | null) {
    const patient = await patientRepository.findById(id)
    if (!patient) throw new Error("Patient not found")

    const result = await patientRepository.softDelete(id)

    return result
  }
}

export const patientService = new PatientService()