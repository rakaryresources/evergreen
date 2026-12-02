import { PatientOnboardingForm } from "@/components/patient-onboarding-form"

export default async function PatientOnboardingPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 md:p-10 bg-muted/30">
      <div className="w-full max-w-lg">
        <PatientOnboardingForm />
      </div>
    </div>
  )
}