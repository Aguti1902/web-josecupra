import {
  Hero, WeekPlanner, LoadSection, SprintTest, DrillBoard, PhotoStrip, Profiles, Prices, Questions,
} from "../../components/public/depro/HomeSections";
import PanelTour from "../../components/public/depro/PanelTour";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PanelTour />
      <WeekPlanner />
      <LoadSection />
      <SprintTest />
      <DrillBoard />
      <PhotoStrip />
      <Profiles />
      <Prices />
      <Questions />
    </>
  );
}
