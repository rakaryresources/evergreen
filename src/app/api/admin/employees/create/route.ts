import { NextRequest, NextResponse } from "next/server"
import { employeeService } from "@/modules/employee/employee.service"
import { requireAdminFromRequest } from "@/lib/auth/rbac"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  let auth
  try {
    auth = requireAdminFromRequest(request)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  const adminRecord = await prisma.admin.findFirst({
    where: { userId: auth.auth.id },
  })

  if (!adminRecord) {
    return NextResponse.json(
      { error: "Admin profile not found. Please run bootstrap or ensure your admin account is properly linked." },
      { status: 404 },
    )
  }

  const body = await request.json()
  const { firstName, middleName, lastName, email, phone, gender, title, dateOfBirth, bloodGroup, pincode, city, state, address } = body

  if (!firstName || !lastName || !email || !phone) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  try {
    const { employee, credentials } = await employeeService.createEmployee({
      firstName,
      middleName,
      lastName,
      email,
      phone,
      gender,
      title,
      dateOfBirth,
      bloodGroup,
      pincode,
      city,
      state,
      address,
      approvedByAdminId: adminRecord.id,
    })

    return NextResponse.json({
      employee: {
        id: employee.id,
        firstName: employee.firstName,
        middleName: employee.middleName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        status: employee.status,
        createdAt: employee.createdAt,
      },
      credentials,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to create employee" },
      { status: err?.message?.includes("already exists") ? 409 : 500 },
    )
  }
}