import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminFromRequest } from "@/lib/auth/rbac"
import { generatePassword } from "@/lib/utils/crypto"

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

  const patient = await prisma.patient.findUnique({ where: { id } })
  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 })
  }

  if (!patient.userId) {
    return NextResponse.json({ error: "Patient has no auth account" }, { status: 400 })
  }

  const newPassword = generatePassword()

  await prisma.account.updateMany({
    where: { userId: patient.userId, providerId: "credential" },
    data: { password: newPassword },
  })

  return NextResponse.json({ success: true, credentials: { email: patient.email, password: newPassword } })
}