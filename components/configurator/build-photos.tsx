import Image from "next/image";

type Photo = { id: string; url: string };

/**
 * Public photo gallery — renders when a build has photos. ARCHIVE: the
 * owner upload/delete manager (Vercel Blob) was removed; no archived build
 * had photos, so in practice this renders nothing.
 */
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
