import { Composition, registerRoot } from "remotion";
import { DealershipWalkthrough } from "./DealershipWalkthrough";

function RemotionRoot() {
  return (
    <Composition
      id="DealershipWalkthrough"
      component={DealershipWalkthrough}
      width={960}
      height={540}
      fps={30}
      durationInFrames={30 * 30}
    />
  );
}

registerRoot(RemotionRoot);
