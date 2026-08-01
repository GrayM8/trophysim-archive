import { getBrandsWithCounts } from "@/app/configurator/admin/queries";
import { BrandForm } from "@/components/configurator/admin/brand-form";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  const brands = await getBrandsWithCounts();

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <p className="label-spaced text-gold">Brands</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {brands.length} {brands.length === 1 ? "brand" : "brands"} — each product
          belongs to exactly one.
        </p>
      </div>

      <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-border/70 text-left">
              <th className="label-spaced px-4 py-3 text-muted-foreground">Brand</th>
              <th className="label-spaced px-4 py-3 text-muted-foreground">Website</th>
              <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                Products
              </th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr
                key={b.id}
                className="border-b border-border/40 transition-colors last:border-0 hover:bg-gold/5"
              >
                <td className="px-4 py-3">
                  <span className="font-medium text-foreground">{b.name}</span>
                  <span className="block text-xs text-muted-foreground">{b.id}</span>
                </td>
                <td className="px-4 py-3">
                  {b.websiteUrl ? (
                    <a
                      href={b.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground transition-colors hover:text-gold"
                    >
                      {b.websiteUrl}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">{b.productCount}</td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-12 text-center text-muted-foreground">
                  No brands yet. Add the first one below.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <BrandForm />
    </div>
  );
}
