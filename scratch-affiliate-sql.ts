/* TEMPORARY — validates the affiliate exposure SQL, deleted after running. */
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

async function run() {
  // Synthetic program rows (CTE) joined against the REAL catalog, proving the
  // `brand_ids @> to_jsonb(brand_id)` containment gives the right exposure.
  const res = await db.execute(sql`
    with p(id, brand_ids) as (
      values
        ('multi', '["fanatec","moza"]'::jsonb),
        ('one',   '["fanatec"]'::jsonb),
        ('none',  '[]'::jsonb),
        ('bogus', '["not-a-real-brand"]'::jsonb)
    )
    select p.id,
           count(pr.id) as product_count,
           count(pr.msrp_cents) as priced_count,
           coalesce(sum(pr.msrp_cents), 0) as cents
    from p
    left join products pr
      on pr.status = 'active'
     and p.brand_ids @> to_jsonb(pr.brand_id)
    group by p.id
    order by cents desc
  `);
  console.log("--- CTE JOIN ---");
  console.table(res.rows);

  // Ground truth from a plain group-by.
  const truth = await db.execute(sql`
    select brand_id, count(*) as n, coalesce(sum(msrp_cents),0) as cents
    from products where status = 'active' and brand_id in ('fanatec','moza')
    group by brand_id order by brand_id
  `);
  console.log("--- GROUND TRUTH ---");
  console.table(truth.rows);

  process.exit(0);
}

run().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
