import { SiteFrame } from "@/components/site-frame";
import Studio from "./studio";

export const metadata = {
  title: "Free Motion Illusion Generator",
  description:
    "Turn your own image or seven animated presets into a motion illusion. Customize and download for free in your browser.",
  alternates: { canonical: "/tools/motion-illusion-generator" },
};

export default function Page() {
  return (
    <SiteFrame showFaqLink={false}>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
          Motion Illusion Generator
        </h1>
        <p className="mt-3 mb-7 text-muted-foreground">
          Watch the center, then pause. The figure disappears into the pattern.
        </p>
        <Studio />
      </main>
    </SiteFrame>
  );
}
