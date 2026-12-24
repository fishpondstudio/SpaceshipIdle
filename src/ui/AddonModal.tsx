import { type Addon, Addons } from "../game/definitions/Addons";
import { ModalComp } from "../utils/ModalManager";
import { AddonComp } from "./components/AddonComp";
import { TextureComp } from "./components/TextureComp";

export function AddonModal({ addon }: { addon: Addon }): React.ReactNode {
   return (
      <ModalComp
         title={
            <>
               <TextureComp name={`Addon/${addon}`} width={16 * 2} className="inline-middle" /> {Addons[addon].name()}
            </>
         }
      >
         <div className="m10">
            <AddonComp addon={addon} showDetails showCraft />
         </div>
      </ModalComp>
   );
}
