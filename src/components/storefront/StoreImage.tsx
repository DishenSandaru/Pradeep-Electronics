import Icon from "./Icon";

/** Product image on an ivory frame, or a quiet placeholder when there is none. */
export default function StoreImage({
  src,
  alt,
  className = "",
  imageClassName = "p-4",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imageClassName?: string;
  eager?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-center overflow-hidden ${
        src ? "bg-[#f3ece0]" : "bg-deep text-dim"
      } ${className}`}
    >
      {src ? (
        // Images live in Supabase storage; next/image would need a remote host allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className={`h-full w-full object-contain mix-blend-multiply ${imageClassName}`}
        />
      ) : (
        <Icon name="box" className="h-1/3 max-h-16 w-1/3 max-w-16" />
      )}
    </div>
  );
}
