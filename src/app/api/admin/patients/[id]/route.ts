import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminFromRequest } from "@/lib/auth/rbac"
import { patientService } from "@/modules/patient/patient.service"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireAdminFromRequest(request)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  const { id } = await params

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      familyMembers: {
        select: {
          id: true,
          role: true,
          family: {
            select: { id: true, familyCode: true, displayName: true },
          },
        },
      },
    },
  })

  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 })
  }

  const { familyMembers, ...patientData } = patient

  return NextResponse.json({
    patient: {
      ...patientData,
      createdAt: patientData.createdAt.toISOString(),
      updatedAt: patientData.updatedAt.toISOString(),
      dateOfBirth: patientData.dateOfBirth?.toISOString() ?? null,
      deletedAt: patientData.deletedAt?.toISOString() ?? null,
      families: familyMembers.map((fm) => ({
        id: fm.id,
        role: fm.role,
        family: fm.family,
      })),
    },
  })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireAdminFromRequest(request)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.patient.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 })
  }

  const body = await request.json()
  const parsedDob = body.dateOfBirth ? new Date(body.dateOfBirth) : null

  try {
    const updated = await patientService.updatePatient(id, {
      firstName: body.firstName,
      middleName: body.middleName ?? null,
      lastName: body.lastName,
      gender: body.gender,
      dateOfBirth: parsedDob,
      age: parsedDob ? Math.floor((Date.now() - parsedDob.getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : null,
      email: body.email,
      phone: body.phone,
      addressLine1: body.addressLine1 ?? null,
      addressLine2: body.addressLine2 ?? null,
      city: body.city ?? null,
      state: body.state ?? null,
      postalCode: body.postalCode ?? null,
    })

    return NextResponse.json({ success: true, patient: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update patient" },
      { status: 500 },
    )
  }
}

export async function DELETE(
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
    await patientService.softDeletePatient(id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Failed to delete patient" },
      { status: err?.message?.includes("not found") ? 404 : 500 },
    )
  }
}