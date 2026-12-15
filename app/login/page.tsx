import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

/** Écran d'accueil : pile de cartes inclinées, logo, slogan, puis formulaire. */
export default function LoginPage() {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-16">
      <div className="flex flex-col items-center gap-8 text-center lg:items-start lg:text-left">
        {/* Logo posé sur une pile de cartes décoratives inclinées. */}
        <div className="relative h-56 w-full max-w-sm sm:h-64">
          <div aria-hidden className="absolute inset-x-10 inset-y-6 -rotate-12 rounded-[20px] bg-sky" />
          <div aria-hidden className="absolute inset-x-8 inset-y-4 rotate-[9deg] rounded-[20px] bg-primary" />
          <div aria-hidden className="absolute inset-x-4 inset-y-12 -rotate-6 rounded-[20px] bg-foreground" />
          <div aria-hidden className="hatch absolute inset-x-6 inset-y-10 rotate-[15deg] rounded-[20px] border-2 border-foreground bg-card" />
          <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 rotate-1 rounded-[20px] bg-card p-4">
            <Image src="/logo.png" alt="Hackathon Hunter" width={1774} height={887} priority className="h-auto w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl">
            Les hackathons repérés pour vous, chaque jour.
          </h1>
          <p className="text-muted-foreground">Espace privé. Connectez-vous avec l’un des emails autorisés.</p>
        </div>
      </div>

      <section aria-labelledby="login-title" className="w-full max-w-md justify-self-center rounded-[20px] bg-card p-6 sm:p-8">
        <h2 id="login-title" className="mb-6 text-2xl font-bold tracking-tight">
          Connexion
        </h2>
        <LoginForm />
      </section>
    </main>
  );
}
