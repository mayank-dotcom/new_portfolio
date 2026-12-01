import HeroSection from '@/components/HeroSection';
import ExperienceSection from '@/components/ExperienceSection';
import ProjectsSection from '@/components/ProjectsSection';
import FooterSection from '@/components/FooterSection';
import FullPageSnap from '@/components/FullPageSnap';
import { OrientationReturnWatcher } from '@/components/LandscapeOrientation';

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-[#222222] overflow-x-clip">
      <FullPageSnap />
      <OrientationReturnWatcher />
      <HeroSection />
      <ExperienceSection />
      <ProjectsSection />
      <FooterSection />
    </main>
  );
}
