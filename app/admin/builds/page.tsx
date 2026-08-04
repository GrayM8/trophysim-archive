import Link from "next/link";
import { getPublishedBuilds } from "@/lib/configurator/queries";
import { unpublishBuild } from "@/lib/configurator/actions";
import { ModerationActions } from "@/components/admin/moderation-actions";

export const dynamic = "force-dynamic";

function fmtDate(d: Date): string {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function AdminBuildsPage() {
  const builds = await getPublishedBuilds();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Completed Builds gallery
        </h2>
        <p className="text-xs text-muted-foreground">
          {builds.length} published {builds.length === 1 ? "build" : "builds"}
        </p>
      </div>

      {builds.length === 0 ? (
        <p className="rounded-sm border border-border/70 bg-card p-8 text-muted-foreground">
          No published builds yet. Builds appear here when owners publish them
          to the public gallery.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left">
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Build
                </th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Author
                </th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Published
                </th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  Votes
                </th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  Comments
                </th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {builds.map((build) => (
                <tr key={build.id} className="transition-colors hover:bg-gold/5">
                  <td className="px-4 py-3">
                    <Link
                      href={`/builds/${build.slug}`}
                      target="_blank"
                      className="font-medium hover:text-gold"
                    >
                      {build.name ?? "Untitled build"}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      /builds/{build.slug}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {build.userName ?? "anonymous"}
                    {build.userUsername && (
                      <span className="block text-xs text-muted-foreground">
                        @{build.userUsername}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {build.publishedAt ? fmtDate(build.publishedAt) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {build.voteCount}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {build.commentCount}
                  </td>
                  <td className="px-4 py-3">
                    <ModerationActions
                      items={[
                        {
                          label: "Unpublish",
                          armedLabel: "Confirm unpublish",
                          danger: true,
                          action: unpublishBuild.bind(null, build.slug),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
