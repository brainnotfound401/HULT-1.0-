import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LiquidTrophyHero } from "@/components/ui/liquid-trophy-hero";
// A separate demo page for the liquid trophy hero. It is not part of the main website yet.
function Demo() {
  return (
    <LiquidTrophyHero
      brand={
        <span>
          Hult Prize <span>Bennett</span>
        </span>
      }
      title="The Hult"
      emphasis="Prize"
      description="A drop of liquid chrome rises and takes the shape of the trophy."
      details="The liquid rises, flares out and settles into the shape of the Hult Prize trophy, then melts back into a drop."
    />
  );
}
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
