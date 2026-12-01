import Photo from "./Photo";
import type { PhotoKey } from "@/lib/photos";

/** Small coral label + serif heading (+ optional text). Used at the top of most sections. */
const SectionHead = ({
  eyebrow,
  title,
  text,
  light = false,
  center = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  light?: boolean;
  center?: boolean;
}) => {
  return (
    <div className={`reveal max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className={`eyebrow mb-4 flex items-center gap-3 ${center ? "justify-center" : ""} ${light ? "text-lagoon-light" : ""}`}>
        <span className="h-px w-8 bg-current" /> {eyebrow}
      </p>
      <h2 className={`text-4xl leading-[1.1] md:text-5xl ${light ? "text-white" : "text-sea"}`}>{title}</h2>
      {text && <p className={`mt-5 text-lg font-light ${light ? "text-white/75" : "text-ink/65"}`}>{text}</p>}
    </div>
  );
};

export default SectionHead;

/**
 * Full-width photo banner with a centered title, used to open a big section
 * (e.g. "Comfortable Stay"). Set `overlap` when the content below should slide up over it.
 */
export const SectionBanner = ({
  photo,
  title,
  text,
  overlap = false,
}: {
  photo: PhotoKey;
  title: React.ReactNode;
  text?: string;
  overlap?: boolean;
}) => {
  return (
    <div className="relative overflow-hidden bg-sea text-center text-white">
      <Photo name={photo} sizes="100vw" />
      <div className="absolute inset-0 bg-sea-dark/60" />
      <div className={`relative mx-auto max-w-3xl px-5 pt-24 md:pt-28 ${overlap ? "pb-40 md:pb-52" : "pb-24 md:pb-28"}`}>
        <h2 className="reveal text-5xl leading-tight md:text-6xl">{title}</h2>
        {text && <p className="reveal mx-auto mt-5 max-w-2xl text-lg font-light text-white/85">{text}</p>}
      </div>
    </div>
  );
};
