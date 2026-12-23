import {
  Hero, WeekPlanner, LoadSection, SprintTest, DrillBoard, Profiles, Prices, Questions,
} from "../../components/public/depro/HomeSections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WeekPlanner />
      <LoadSection />
      <SprintTest />
      <DrillBoard />
      <Profiles />
      <Prices />
      <Questions />
    </>
  );
}
