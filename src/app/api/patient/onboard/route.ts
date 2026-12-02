import { NextRequest, NextResponse } from "next/server"
import { patientService } from "@/modules/patient/patient.service"
import { auth } from "@/lib/auth/better-auth"

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session?.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const body = await request.json()
    const { firstName, middleName, lastName, dateOfBirth, gender, phone, addressLine1, addressLine2, city, state, postalCode } = body

    if (!firstName || !lastName) {
      return NextResponse.json(
        { error: "First name and last name are required" },
        { status: 400 },
      )
    }

    const email = session.user.email

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const { patient } = await patientService.onboardPatient({
      firstName,
      middleName,
      lastName,
      email,
      phone: phone ?? "",
      dateOfBirth,
      gender,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
    })

    return NextResponse.json({
      ok: true,
      patient: {
        id: patient.id,
        patientCode: patient.patientCode,
        firstName: patient.firstName,
        lastName: patient.lastName,
        phone: patient.phone,
        email: patient.email,
      },
      redirectTo: "/patient",
    })
  } catch (err: any) {
    console.error("[patient/onboard] error:", err)
    return NextResponse.json(
      { error: err?.message ?? "Failed to create profile" },
      { status: err?.message?.includes("already exists") ? 409 : 500 },
    )
  }
}