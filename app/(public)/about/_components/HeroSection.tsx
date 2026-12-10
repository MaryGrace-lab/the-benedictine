import { PageHero } from "@/components/PublicLayout/PageHero";

export default function HeroSection() {
  return (
    <PageHero
      eyebrow="Est. 2017 · Catholic Education Centre"
      title={
        <>
          Excellence in <span className="text-brand-gold">Education</span> &amp;
          Character
        </>
      }
      description="A legacy of academic brilliance, guided by Catholic faith, discipline, and innovation in Benin City since 2017."
    />
  );
}
