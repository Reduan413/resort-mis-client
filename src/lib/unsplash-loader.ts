"use client";

// next/image loader: the `src` we pass is an Unsplash photo id ("photo-123-abc").
// Unsplash's CDN resizes and serves modern formats itself, so no Next image server is needed.
// When the resort's own photos arrive, put them in /public and paths starting with "/" pass through.
const unsplashLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) => {
  if (src.startsWith("/")) return src;
  if (src.startsWith("https://images.unsplash.com/")) src = src.replace("https://images.unsplash.com/", "").split("?")[0];
  else if (/^https?:\/\//.test(src)) return src; // any other full URL is used as-is
  return `https://images.unsplash.com/${src}?auto=format&fit=crop&w=${width}&q=${quality ?? 72}`;
};

export default unsplashLoader;
