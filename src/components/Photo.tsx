import Image from "next/image";
import { PHOTOS, PhotoKey } from "@/lib/photos";

type Props = { sizes?: string; priority?: boolean; className?: string } & ({ name: PhotoKey } | { src: string; alt: string });

/** Fills its (relatively positioned) parent with a cropped photo. Accepts a library key or any image src. */
const Photo = (props: Props) => {
  const { sizes = "100vw", priority = false, className = "" } = props;
  const { src, alt } = "name" in props ? { src: PHOTOS[props.name].id, alt: PHOTOS[props.name].alt } : props;
  if (!src) return <div className="absolute inset-0 bg-sand" />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
};

export default Photo;
