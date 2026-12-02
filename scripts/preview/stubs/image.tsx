export default function Image({ src, alt, fill: _f, priority: _p, unoptimized: _u, ...p }: { src: string; alt: string; [k: string]: unknown }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={String(src)} alt={alt} {...(p as object)} />;
}
