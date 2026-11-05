import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ForgotPasswordForm } from "@/components/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-secondary px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Link href="/" className="mb-3 text-sm font-semibold tracking-tight">CONN-WRY</Link>
          <CardTitle className="text-2xl">Forgot password?</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enter your account email and we will send you a secure reset link.
          </p>
        </CardHeader>
        <CardContent>
          <ForgotPasswordForm />
        </CardContent>
      </Card>
    </main>
  )
}
