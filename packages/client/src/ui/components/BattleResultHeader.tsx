import { getGradient, useMantineTheme } from "@mantine/core";
import { $t, L } from "../../utils/i18n";

export function DefeatedHeaderComp(): React.ReactNode {
   const theme = useMantineTheme();
   return (
      <div
         className="p10 mb10 col cc"
         style={{
            color: "#fff",
            borderRadius: "0.5rem",
            background: getGradient({ deg: 180, from: "red.5", to: "red.9" }, theme),
         }}
      >
         <div className="mi" style={{ fontSize: "12.8rem" }}>
            swords
         </div>
         <div style={{ fontSize: "2.4rem" }}>{$t(L.Defeated)}</div>
      </div>
   );
}

export function VictoryHeaderComp({ title }: { title: string }): React.ReactNode {
   const theme = useMantineTheme();
   return (
      <div
         className="p10 mb10 col cc"
         style={{
            color: "#fff",
            borderRadius: "0.5rem",
            background: getGradient({ deg: 180, from: "green.5", to: "green.9" }, theme),
         }}
      >
         <div className="mi" style={{ fontSize: "9.6rem" }}>
            trophy
         </div>
         <div style={{ fontSize: "2.4rem" }}>{title}</div>
      </div>
   );
}

export function PrestigeHeaderComp(): React.ReactNode {
   const theme = useMantineTheme();
   return (
      <div
         className="p10 mb10 col cc"
         style={{
            color: "#fff",
            borderRadius: "0.5rem",
            background: getGradient({ deg: 180, from: "space.5", to: "space.9" }, theme),
         }}
      >
         <div className="mi" style={{ fontSize: "12.8rem" }}>
            model_training
         </div>
         <div style={{ fontSize: "2.4rem" }}>{$t(L.Prestige)}</div>
      </div>
   );
}
