import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const MAX_PHOTOS_PER_BUILD = 6;

/**
 * Issues client-upload tokens for build photos. Only the build's owner gets
 * a token, uploads are confined to the build's pathname prefix, and the
 * photo cap is enforced before the upload starts. Row registration happens
 * via the addBuildPhoto server action after the upload completes (works in
 * local dev, where onUploadCompleted callbacks can't reach us).
 *
 * Also issues tokens for admin product images under `products/` — admin-only,
 * no row registration (the product form saves the URL through create/update).
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const session = await auth.api.getSession({
          headers: request.headers,
        });
        if (!session) throw new Error("Sign in to upload photos.");

        // Admin product images: products/<slug or "unassigned">/<filename>
        if (pathname.startsWith("products/")) {
          if (session.user.role !== "admin") {
            throw new Error("Only admins can upload product images.");
          }
          return {
            // Raster only — next/image won't render SVG without
            // dangerouslyAllowSVG, and public SVG blobs keep active content.
            allowedContentTypes: [
              "image/jpeg",
              "image/png",
              "image/webp",
              "image/avif",
            ],
            maximumSizeInBytes: 8 * 1024 * 1024,
            addRandomSuffix: true,
          };
        }

        let slug = "";
        try {
          slug = String(JSON.parse(clientPayload ?? "{}").slug ?? "");
        } catch {
          throw new Error("Bad upload request.");
        }
        const build = await db.query.builds.findFirst({
          where: eq(schema.builds.slug, slug),
        });
        if (!build || build.userId !== session.user.id) {
          throw new Error("Only the build's owner can add photos.");
        }
        if (!pathname.startsWith(`builds/${build.id}/`)) {
          throw new Error("Bad upload path.");
        }
        const countRow = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(schema.buildPhotos)
          .where(eq(schema.buildPhotos.buildId, build.id));
        if ((countRow[0]?.count ?? 0) >= MAX_PHOTOS_PER_BUILD) {
          throw new Error(`Limit is ${MAX_PHOTOS_PER_BUILD} photos per build.`);
        }

        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
          ],
          maximumSizeInBytes: 8 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Registration handled by the addBuildPhoto server action.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
