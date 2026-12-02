import { auth } from "@/lib/auth/better-auth"
import { headers } from "next/headers"
import type { AppRole } from "./rbac"

export interface AuthUser {
  id: string
  email: string | null
  role: AppRole | null
  name: string | null
}

export async function getSession() {
  const headersList = await headers()
  return auth.api.getSession({
    headers: headersList,
  })
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const session = await getSession()
  if (!session?.user) return null

  return {
    id: session.user.id,
    email: session.user.email ?? null,
    role: (session.user as any).role ?? null,
    name: session.user.name ?? null,
  }
}

export function getAuthUserFromRequest(request: Request): AuthUser | null {
  const id = request.headers.get("x-auth-user-id")
  if (!id) return null

  return {
    id,
    email: request.headers.get("x-auth-user-email"),
    role: (request.headers.get("x-auth-user-role") as AppRole) ?? null,
    name: request.headers.get("x-auth-user-name"),
  }
}