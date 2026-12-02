import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminFromRequest } from "@/lib/auth/rbac"
import { employeeService } from "@/modules/employee/employee.service"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireAdminFromRequest(request)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  const { id } = await params

  try {
    const { credentials } = await employeeService.resetPassword(id)
    return NextResponse.json({ credentials })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to reset password" },
      { status: err?.message?.includes("not found") ? 404 : 500 },
    )
  }
}