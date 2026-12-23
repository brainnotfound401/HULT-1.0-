import { LiquidTrophyHero } from "@/components/ui/liquid-trophy-hero";

/**
 * The earlier hero: a liquid-metal drop that throws a stream which writes "Hult Prize" in chrome,
 * then turns into the trophy and melts back into a drop, on a loop.
 */
export default function LiquidHero() {
  return (
    <div className="site-hero">
      <LiquidTrophyHero
        header={false}
        interactive={false}
        alwaysPlay
        theme="dark"
        showFinishes={false}
        title="Hult"
        emphasis="Prize"
        description="One million to change the world. Hult Prize at Bennett University helps students build startups that solve real problems."
        actions={
          <a className="liq-watch" href="https://www.hultprize.org/register">
            Register your team
          </a>
        }
      />
    </div>
  );
}
