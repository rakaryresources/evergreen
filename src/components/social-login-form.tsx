import { GoogleLoginButton } from "@/components/google-login-button"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type LoginRole = "patient" | "business"

export function SocialLoginForm({
  role,
  className,
}: {
  role: LoginRole
  className?: string
}) {
  const isPatient = role === "patient"

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="p-6 md:p-8">
            <FieldGroup>
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-bold">
                  {isPatient ? "Patient Login" : "Business Login"}
                </h1>
                <p className="text-balance text-muted-foreground">
                  {isPatient
                    ? "Sign in with your Google account to access your health records."
                    : "Sign in with your Google account to manage your business."}
                </p>
              </div>
              <GoogleLoginButton role={role} />
            </FieldGroup>
          </div>
          <div className="relative hidden bg-muted md:block">
            <img
              src="/login-bg.svg"
              alt="Evergreen"
              className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}