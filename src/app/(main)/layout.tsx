import { MobileTabBar } from "@/components/shell/MobileTabBar";
import { RightRail } from "@/components/shell/RightRail";
import { Sidebar } from "@/components/shell/Sidebar";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1265px] items-start px-0 sm:px-4">
      <Sidebar />
      <main className="min-h-screen w-full min-w-0 border-x border-[var(--border)] pb-20 sm:max-w-[600px] sm:pb-0">
        {children}
      </main>
      <RightRail />
      <MobileTabBar />
    </div>
  );
}
