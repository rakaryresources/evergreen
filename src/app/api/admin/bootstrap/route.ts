import { NextRequest, NextResponse } from "next/server"
import { adminService } from "@/modules/admin/admin.service"

export async function POST(request: NextRequest) {
  const bootstrapKey = request.headers.get("x-bootstrap-key")

  if (!bootstrapKey || bootstrapKey !== process.env.ADMIN_BOOTSTRAP_KEY) {
    return NextResponse.json({ error: "Invalid bootstrap key" }, { status: 403 })
  }

  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminEmail || !adminPassword) {
    return NextResponse.json(
      { error: "ADMIN_EMAIL and ADMIN_PASSWORD not configured" },
      { status: 500 },
    )
  }

  try {
    const result = await adminService.bootstrap({
      email: adminEmail,
      password: adminPassword,
      firstName: "Admin",
      lastName: "User",
      phone: "0000000000",
    })

    if (!result.isNew) {
      return NextResponse.json({ message: "Admin already exists", id: result.admin.id })
    }

    return NextResponse.json({ message: "Admin created", id: result.admin.id })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to bootstrap admin" },
      { status: 500 },
    )
  }
}