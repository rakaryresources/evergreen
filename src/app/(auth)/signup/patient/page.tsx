import Link from "next/link"
import { GoogleLoginButton } from "@/components/google-login-button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function PatientSignupPage() {
  return (
    <div className="w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Patient Registration</CardTitle>
          <CardDescription>
            Sign up with your Google account to register as a patient.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <GoogleLoginButton role="patient" />
          <p className="text-center text-sm text-muted-foreground">
            Already have access?{" "}
            <Link href="/login/patient" className="underline underline-offset-4">
              Login
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}