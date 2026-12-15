import { SiteHeader } from "@/components/site-header";

/** Mise en page des pages connectées (tableau de bord, état). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {children}
      </main>
    </>
  );
}
