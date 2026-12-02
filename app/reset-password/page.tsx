import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ResetPasswordForm } from "@/components/reset-password-form"

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>
}) {
  const params = await searchParams

  return (
    <main className="flex min-h-svh items-center justify-center bg-secondary px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Link href="/" className="mb-3 text-sm font-semibold tracking-tight">CONN-WRY</Link>
          <CardTitle className="text-2xl">Set a new password</CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose a new password for your Conn-Wry account.
          </p>
        </CardHeader>
        <CardContent>
          <ResetPasswordForm
            token={params.token ?? ""}
            invalidToken={params.error === "INVALID_TOKEN"}
          />
        </CardContent>
      </Card>
    </main>
  )
}
