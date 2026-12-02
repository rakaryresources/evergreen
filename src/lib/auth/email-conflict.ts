import { prisma } from "@/lib/db"

type EmailConflictResult = {
  conflict: false
} | {
  conflict: true
  entityType: "employee" | "patient" | "business" | "admin"
}

export async function checkEmailConflict(
  email: string,
  opts?: {
    excludeRole?: "employee" | "patient" | "business" | "admin"
    excludePatientId?: string
  },
): Promise<EmailConflictResult> {
  const { excludeRole, excludePatientId } = opts ?? {}

  const employee = await prisma.employee.findUnique({ where: { email } })
  if (employee && excludeRole !== "employee") {
    return { conflict: true, entityType: "employee" }
  }

  const patient = await prisma.patient.findFirst({
    where: {
      email,
      deletedAt: null,
      ...(excludePatientId ? { id: { not: excludePatientId } } : {}),
    },
  })
  if (patient && excludeRole !== "patient") {
    return { conflict: true, entityType: "patient" }
  }

  const business = await prisma.business.findFirst({
    where: { contactEmail: email, deletedAt: null },
  })
  if (business && excludeRole !== "business") {
    return { conflict: true, entityType: "business" }
  }

  const admin = await prisma.admin.findFirst({ where: { email } })
  if (admin && excludeRole !== "admin") {
    return { conflict: true, entityType: "admin" }
  }

  const existingAuthUser = await prisma.user.findUnique({ where: { email } })
  if (existingAuthUser) {
    return { conflict: true, entityType: "patient" }
  }

  return { conflict: false }
}

const ENTITY_LABELS: Record<string, string> = {
  employee: "An employee",
  patient: "A patient",
  business: "A business",
  admin: "An admin",
}

export function formatEmailConflictError(entityType: string): string {
  return `${ENTITY_LABELS[entityType] ?? "A user"} with this email address already exists. Please use a different email.`
}