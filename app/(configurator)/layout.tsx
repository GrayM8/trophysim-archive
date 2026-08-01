import {
  getCategories,
  getCategoryCounts,
} from "@/lib/configurator/queries";
import { ConfiguratorSubnav } from "@/components/configurator/subnav";

export default async function ConfiguratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, counts] = await Promise.all([
    getCategories(),
    getCategoryCounts(),
  ]);
  return (
    <>
      <ConfiguratorSubnav categories={categories} counts={counts} />
      {children}
    </>
  );
}
