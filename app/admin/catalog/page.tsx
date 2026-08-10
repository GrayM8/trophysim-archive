import { getCategories } from "@/lib/configurator/queries";
import {
  ADMIN_PRODUCT_SORTS,
  getAdminProducts,
  type AdminProductSort,
  type ProductStatus,
} from "@/app/admin/queries";
import { CatalogTable } from "@/components/admin/catalog-table";
import {
  PER_PAGE_OPTIONS,
  type CatalogParams,
} from "@/components/admin/catalog-params";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    q?: string;
    status?: string;
    missingImage?: string;
    sort?: string;
    dir?: string;
    page?: string;
    per?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const category = sp.category ?? "";
  // Deep-linked from the dashboard's action queue — applied on arrival.
  const status = (["draft", "active", "discontinued"] as const).includes(
    sp.status as ProductStatus,
  )
    ? (sp.status as ProductStatus)
    : "";
  const missingImage = sp.missingImage === "1";
  const sort = ADMIN_PRODUCT_SORTS.includes(sp.sort as AdminProductSort)
    ? (sp.sort as AdminProductSort)
    : "category";
  const dir = sp.dir === "desc" ? "desc" : "asc";
  const per = PER_PAGE_OPTIONS.includes(Number(sp.per)) ? Number(sp.per) : 25;
  const requestedPage = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [categories, first] = await Promise.all([
    getCategories(),
    getAdminProducts({
      categoryId: category || undefined,
      q: q || undefined,
      status: status || undefined,
      missingImage: missingImage || undefined,
      sort,
      dir,
      page: requestedPage,
      per,
    }),
  ]);

  // Clamp to the last page if a filter change stranded the page param.
  const maxPage = Math.max(1, Math.ceil(first.total / per));
  const page = Math.min(requestedPage, maxPage);
  const { rows, total } =
    page === requestedPage
      ? first
      : await getAdminProducts({
          categoryId: category || undefined,
          q: q || undefined,
          status: status || undefined,
          missingImage: missingImage || undefined,
          sort,
          dir,
          page,
          per,
        });

  const params: CatalogParams = {
    q,
    category,
    status,
    missingImage,
    sort,
    dir,
    page,
    per,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="label-spaced text-gold">Catalog</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {total} {total === 1 ? "product" : "products"}
          {q || category ? " matching your filters" : " across all categories"} —
          all statuses.
        </p>
      </div>
      <CatalogTable
        rows={rows}
        categories={categories}
        total={total}
        params={params}
      />
    </div>
  );
}
