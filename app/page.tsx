import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import BestSellers from "@/components/BestSellers";
import CategoryTiles from "@/components/CategoryTiles";
import Mission from "@/components/Mission";
import Community from "@/components/Community";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <Marquee />
        <BestSellers />
        <CategoryTiles />
        <Mission />
        <Community />
      </main>
      <Footer />
    </>
  );
}
