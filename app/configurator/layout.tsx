import { getCategories } from "@/lib/configurator/queries";
import { ConfiguratorSubnav } from "@/components/configurator/subnav";

export default async function ConfiguratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categories = await getCategories();
  return (
    <>
      <ConfiguratorSubnav categories={categories} />
      {children}
    </>
  );
}
