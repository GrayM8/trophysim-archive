"use client";

import { usePathname } from "next/navigation";

const SELF_FOOTERED_PREFIXES = ["/showcase"];

export function LayoutChrome({
  header,
  footer,
  grain,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  grain: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const selfFootered = SELF_FOOTERED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  return (
    <>
      {grain}
      {header}
      <div className="flex-1 flex flex-col">{children}</div>
      {!selfFootered && footer}
    </>
  );
}
