import { Logo } from "@/components/shell/Logo";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[520px] flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 inline-flex justify-center">
        <Logo />
      </Link>
      <div className="card p-6">{children}</div>
    </div>
  );
}
