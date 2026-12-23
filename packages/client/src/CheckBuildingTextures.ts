import { forEach } from "@project/shared/src/utils/Helper";
import { Config } from "./game/Config";
import type { Building } from "./game/definitions/Buildings";
import { getTechForBuilding } from "./game/logic/TechLogic";
import { G } from "./utils/Global";

export function checkBuildingTextures(): void {
   forEach(Config.Buildings, (b, def) => {
      if (!G.textures.has(`Building/${b}`)) {
         if (getTechForBuilding(b)) {
            console.error(`Texture not found for Building: ${b}`);
         } else {
            console.warn(`Texture not found for Building: ${b}`);
         }
      }
      console.assert(G.textures.has(`Projectile/${def.type}`), `Texture not found for Projectile: ${def.type}`);
   });

   G.textures.forEach((_, key) => {
      if (key.startsWith("Building/")) {
         const building = key.replace("Building/", "") as Building;
         if (!Config.Buildings[building]) {
            console.warn(`Texture found for unknown Building: ${key}`);
         }
      }
   });
}
