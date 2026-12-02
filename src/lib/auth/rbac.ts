import { headers } from "next/headers"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth/better-auth"
import type { AuthUser } from "./get-user"

export type AppRole = "super_admin" | "admin" | "employee" | "business" | "patient"

export function isAdmin(role: string | null): boolean {
  return role === "admin" || role === "super_admin"
}

function requireRoleFromAuth(authUser: AuthUser, allowed: AppRole | AppRole[]) {
  const allowedRoles = Array.isArray(allowed) ? allowed : [allowed]
  if (!authUser.role || !allowedRoles.includes(authUser.role)) {
    throw new Error("Forbidden")
  }
  return { auth: authUser, role: authUser.role }
}

export async function requireRole(allowed: AppRole | AppRole[]) {
  const headersList = await headers()
  const authUser: AuthUser = {
    id: headersList.get("x-auth-user-id") ?? "",
    email: headersList.get("x-auth-user-email"),
    role: (headersList.get("x-auth-user-role") as AppRole) ?? null,
    name: headersList.get("x-auth-user-name"),
  }

  if (!authUser.id) throw new Error("Unauthorized")
  return requireRoleFromAuth(authUser, allowed)
}

export async function requireAdmin() {
  return requireRole(["admin", "super_admin"])
}

export function requireRoleFromRequest(request: Request, allowed: AppRole | AppRole[]) {
  const id = request.headers.get("x-auth-user-id")
  const authUser: AuthUser = {
    id: id ?? "",
    email: request.headers.get("x-auth-user-email"),
    role: (request.headers.get("x-auth-user-role") as AppRole) ?? null,
    name: request.headers.get("x-auth-user-name"),
  }

  if (!authUser.id) throw new Error("Unauthorized")
  return requireRoleFromAuth(authUser, allowed)
}

export function requireAdminFromRequest(request: Request) {
  return requireRoleFromRequest(request, ["admin", "super_admin"])
}

export function requireEmployeeFromRequest(request: Request) {
  return requireRoleFromRequest(request, ["employee"])
}

export function requireBusinessFromRequest(request: Request) {
  return requireRoleFromRequest(request, ["business"])
}

export async function resolveProfile(userId: string) {
  const [admin, employee, patient, business] = await Promise.all([
    prisma.admin.findFirst({ where: { userId } }),
    prisma.employee.findFirst({ where: { userId } }),
    prisma.patient.findFirst({ where: { userId } }),
    prisma.business.findFirst({ where: { userId } }),
  ])

  if (admin) {
    return {
      type: admin.isSuperAdmin ? ("super_admin" as const) : ("admin" as const),
      profile: admin,
    }
  }

  if (employee) return { type: "employee" as const, profile: employee }
  if (patient) return { type: "patient" as const, profile: patient }
  if (business) return { type: "business" as const, profile: business }

  return null
}

export async function resolveRoleFromProfile(userId: string): Promise<AppRole | null> {
  const profile = await resolveProfile(userId)
  if (!profile) return null
  return profile.type
}