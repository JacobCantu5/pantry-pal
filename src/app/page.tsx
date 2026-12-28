import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { GetStarted } from "@/components/landing/GetStarted";
import { Header } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";

// Serenity page pattern: Hero → Features → CTA → Contact
export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <Features />
        <GetStarted />
      </main>
      <Footer />
    </>
  );
}
