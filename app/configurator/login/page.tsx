import type { Metadata } from "next";
import { LoginForm } from "@/components/configurator/login-form";

export const metadata: Metadata = {
  title: "Sign in — Configurator Admin",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-[60svh] w-full max-w-md flex-col justify-center px-6 py-24">
      <span className="label-spaced text-gold">Configurator admin</span>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
        Sign in
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Founder accounts only. Public builds don&rsquo;t need an account.
      </p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </main>
  );
}
