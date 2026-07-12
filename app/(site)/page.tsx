// Home régénérée toutes les 60 s : les changements de catalogue faits dans
// l'admin apparaissent sans redéploiement.
export const revalidate = 60;

import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import BestSellers from "@/components/BestSellers";
import CategoryTiles from "@/components/CategoryTiles";
import Mission from "@/components/Mission";
import Community from "@/components/Community";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <BestSellers />
      <CategoryTiles />
      <Mission />
      <Community />
    </>
  );
}
