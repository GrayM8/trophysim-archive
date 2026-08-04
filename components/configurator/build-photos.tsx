"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Loader2, X } from "lucide-react";
import { upload } from "@vercel/blob/client";
import { authClient } from "@/lib/auth-client";
import {
  addBuildPhoto,
  removeBuildPhoto,
} from "@/lib/configurator/actions";
import { track } from "@/lib/analytics";

const MAX_PHOTOS = 6;

type Photo = { id: string; url: string };

/** Public photo gallery — renders for everyone when photos exist. */
export function BuildPhotoGallery({
  photos,
  buildName,
}: {
  photos: Photo[];
  buildName: string;
}) {
  if (photos.length === 0) return null;
  return (
    <div
      className={`mb-8 grid gap-2 ${
        photos.length === 1 ? "grid-cols-1" : "grid-cols-2 md:grid-cols-3"
      }`}
    >
      {photos.map((photo, i) => (
        <a
          key={photo.id}
          href={photo.url}
          target="_blank"
          rel="noopener"
          className={`relative overflow-hidden rounded-sm border border-border/60 bg-muted/40 ${
            photos.length === 1 ? "aspect-video" : "aspect-[4/3]"
          } ${i === 0 && photos.length > 1 ? "col-span-2 row-span-2 md:col-span-2" : ""}`}
        >
          <Image
            src={photo.url}
            alt={`${buildName} — photo ${i + 1}`}
            fill
            sizes={i === 0 ? "(max-width: 768px) 100vw, 66vw" : "(max-width: 768px) 50vw, 33vw"}
            className="object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </a>
      ))}
    </div>
  );
}

/**
 * Owner-only photo manager: upload (client → Blob) + delete. Admin photo
 * moderation lives in the admin portal — the removeBuildPhoto action keeps
 * its admin capability, but no admin controls render on the public page.
 */
export function BuildPhotosManager({
  slug,
  buildId,
  ownerId,
  photos,
}: {
  slug: string;
  buildId: string;
  ownerId: string | null;
  photos: Photo[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(session && ownerId && session.user.id === ownerId);
  if (!isOwner) return null;

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    if (files.length === 0) return;
    e.target.value = "";
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`Limit is ${MAX_PHOTOS} photos per build.`);
      return;
    }
    setUploading(true);
    setError(null);
    const batch = files.slice(0, room);
    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i];
        setProgress(`Uploading ${i + 1} of ${batch.length}…`);
        const blob = await upload(`builds/${buildId}/${file.name}`, file, {
          access: "public",
          handleUploadUrl: "/api/blob/upload",
          clientPayload: JSON.stringify({ slug }),
        });
        const result = await addBuildPhoto({ slug, url: blob.url });
        if (!result.ok) throw new Error(result.error);
        track("build_photo_uploaded", { build_slug: slug });
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed — try again.");
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  async function handleDelete(photoId: string) {
    const result = await removeBuildPhoto(photoId);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <div className="mt-8 rounded-sm border border-border/70 bg-card px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-medium">
          <Camera className="size-4 text-gold" />
          Photos
          <span className="text-xs font-normal text-muted-foreground">
            {photos.length}/{MAX_PHOTOS}
          </span>
        </p>
        {isOwner && photos.length < MAX_PHOTOS && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleFiles}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-gold bg-gold px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Camera className="size-3.5" />
              )}
              {uploading ? (progress ?? "Uploading…") : "Add photos"}
            </button>
          </>
        )}
      </div>

      {photos.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative aspect-square overflow-hidden rounded-sm border border-border/60"
            >
              <Image
                src={photo.url}
                alt=""
                fill
                sizes="120px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => handleDelete(photo.id)}
                aria-label="Delete photo"
                className="absolute right-1 top-1 rounded-sm bg-carbon/70 p-1 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      <p className="mt-3 text-[10px] text-muted-foreground/70">
        JPEG/PNG/WebP/AVIF, up to 8 MB each. The first photo becomes the
        gallery cover.
      </p>
    </div>
  );
}
