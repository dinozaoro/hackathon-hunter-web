import Image from "next/image";
import Link from "next/link";
import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NavLinks } from "@/components/nav-links";

/** En-tête commun aux pages connectées : logo, navigation, déconnexion. */
export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-4 pt-5 sm:px-6">
      <Link href="/" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Image src="/logo.png" alt="Hackathon Hunter" width={120} height={60} priority />
      </Link>
      <div className="order-last w-full sm:order-none sm:w-auto">
        <NavLinks />
      </div>
      {/* Simple formulaire : la déconnexion fonctionne même sans JavaScript. */}
      <form action="/api/auth/logout" method="post" className="ml-auto">
        <Button type="submit" variant="outline" size="lg">
          <LogOutIcon data-icon="inline-start" />
          Déconnexion
        </Button>
      </form>
    </header>
  );
}
