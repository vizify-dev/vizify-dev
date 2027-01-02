import type { ReactNode } from "react";
import PublicSiteFooter from "@/components/PublicSiteFooter";
import PublicSiteHeader from "@/components/PublicSiteHeader";
import PublicScrollReveal from "@/components/PublicScrollReveal";

export default function PublicMarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F8FC] text-[#0B1220]">
      <PublicSiteHeader />
      <main>{children}</main>
      <PublicSiteFooter />
      <PublicScrollReveal />
    </div>
  );
}
