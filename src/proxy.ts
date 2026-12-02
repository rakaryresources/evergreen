import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth/better-auth"

const PUBLIC_PATHS = [
  "/",
  "/about",
  "/contact",
  "/services",
  "/login",
  "/signup",
  "/onboarding",
  "/onboarding/patient",
  "/employee/login",
  "/employee/register",
]

const ROLE_ROUTE_PREFIXES: Record<string, string[]> = {
  super_admin: ["/admin"],
  admin: ["/admin"],
  employee: ["/employee"],
  business: ["/business"],
  patient: ["/patient"],
}

const PUBLIC_API_PREFIXES = [
  "/api/auth",
]

const API_ROLE_PREFIXES: Record<string, string[]> = {
  super_admin: ["/api/admin"],
  admin: ["/api/admin"],
  employee: ["/api/employee"],
  business: ["/api/business"],
  patient: [],
}

function isPublic(path: string) {
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"))
}

function getAllowedPrefixes(role: string | null) {
  if (!role) return []
  return ROLE_ROUTE_PREFIXES[role] ?? []
}

function getAllowedApiPrefixes(role: string | null) {
  if (!role) return []
  return API_ROLE_PREFIXES[role] ?? []
}

function getDefaultRedirect(role: string | null) {
  switch (role) {
    case "super_admin":
    case "admin":
      return "/admin"
    case "employee":
      return "/employee"
    case "business":
      return "/business"
    case "patient":
      return "/patient"
    default:
      return "/login"
  }
}

function setAuthHeaders(
  headers: Headers,
  user: { id: string; email?: string | null; name?: string | null },
  role: string,
) {
  headers.set("x-auth-user-id", user.id)
  headers.set("x-auth-user-email", user.email ?? "")
  headers.set("x-auth-user-role", role)
  if (user.name) headers.set("x-auth-user-name", user.name)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  if (isPublic(pathname)) {
    return NextResponse.next()
  }

  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const session = await auth.api.getSession({
    headers: request.headers,
  })

  if (!session?.user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const role = (session.user as any).role as string | null ?? null

  const requestHeaders = new Headers(request.headers)
  requestHeaders.delete("x-auth-user-id")
  requestHeaders.delete("x-auth-user-email")
  requestHeaders.delete("x-auth-user-role")
  requestHeaders.delete("x-auth-user-name")
  setAuthHeaders(requestHeaders, session.user, role ?? "")
  response = NextResponse.next({ request: { headers: requestHeaders } })

  if (pathname.startsWith("/api/")) {
    const allowedApiPrefixes = getAllowedApiPrefixes(role)
    const protectedApiPrefixes = Object.values(API_ROLE_PREFIXES).flat()
    const isProtectedApi = protectedApiPrefixes.some((prefix) => pathname.startsWith(prefix))
    const hasApiAccess = allowedApiPrefixes.some((prefix) => pathname.startsWith(prefix))

    if (isProtectedApi && !hasApiAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return response
  }

  if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
    return NextResponse.redirect(new URL(getDefaultRedirect(role), request.url))
  }

  const allowedPrefixes = getAllowedPrefixes(role)
  const hasAccess = allowedPrefixes.some((prefix) => pathname.startsWith(prefix))

  if (!hasAccess) {
    return NextResponse.redirect(new URL(getDefaultRedirect(role), request.url))
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}