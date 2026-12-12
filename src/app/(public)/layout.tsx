import { HeaderPublik } from "@/components/layout/HeaderPublik";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <HeaderPublik />
      <main className="urut-halaman mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:py-10">{children}</main>
    </div>
  );
}
