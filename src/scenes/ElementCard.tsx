import { BitmapText, Container, type DestroyOptions, Sprite } from "pixi.js";
import { Fonts } from "../assets";
import { Config } from "../game/Config";
import { GameStateUpdated } from "../game/Events";
import { showError } from "../game/logic/AlertLogic";
import { hasPermanentElementUpgrade } from "../game/logic/QuantumElementLogic";
import { type ElementSymbol, GroupBlockLabel, PeriodicTable, StandardStateLabel } from "../game/PeriodicTable";
import { showPanel } from "../ui/common/ShowPanel";
import { ElementModal } from "../ui/ElementModal";
import { playSound } from "../ui/Sound";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { UnicodeText } from "../utils/UnicodeText";
import { RedCircle } from "./RedCircle";

export class ElementCard extends Container {
   private _frame: Sprite;
   private _redCircle: RedCircle;
   private _content: Container;

   constructor(
      private readonly _elementSymbol: ElementSymbol,
      private readonly _tint: number = 0xffffff,
      private readonly _alpha: number = 0.5,
   ) {
      super();

      const element = PeriodicTable[_elementSymbol];

      this._frame = this.addChild(new Sprite(G.textures.get("Misc/ElementFrame")));
      this._frame.alpha = this._alpha;
      this._frame.tint = this._tint;

      this._content = this.addChild(new Container());

      const symbol = this._content.addChild(
         new BitmapText({
            text: element.symbol,
            style: { fontFamily: Fonts.SpaceshipIdle, fontSize: 96 },
            tint: this._tint,
         }),
      );
      symbol.anchor.set(0.5, 0.5);
      symbol.position.set(100, 75);

      const name = this._content.addChild(
         new UnicodeText(element.name(), {
            fontName: Fonts.SpaceshipIdle,
            fontSize: 24,
            tint: this._tint,
         }),
      );
      name.anchor.set(0.5, 0.5);
      name.position.set(100, 145);

      while (name.width > 180) {
         --name.size;
      }

      const number = this._content.addChild(
         new BitmapText({
            text: element.atomicNumber,
            style: { fontFamily: Fonts.SpaceshipIdle, fontSize: 36 },
            tint: this._tint,
         }),
      );
      number.anchor.set(0, 0.5);
      number.position.set(25, 25);

      const mass = this._content.addChild(
         new BitmapText({
            text: element.atomicMass,
            style: { fontFamily: Fonts.SpaceshipIdle, fontSize: 24 },
            tint: this._tint,
         }),
      );
      mass.anchor.set(1, 0.5);
      mass.position.set(190, 20);

      const description = this._content.addChild(
         new UnicodeText(`${GroupBlockLabel[element.groupBlock]()}    ${StandardStateLabel[element.standardState]()}`, {
            fontName: Fonts.SpaceshipIdle,
            fontSize: 16,
            tint: this._tint,
         }),
      );

      while (description.width > 170) {
         --description.size;
      }

      description.anchor.set(0.5, 0.5);
      description.position.set(90, 180);

      this._redCircle = this._content.addChild(new RedCircle());
      this._redCircle.position.set(190, 10);
      this._redCircle.toggle(false);
   }

   startListening() {
      GameStateUpdated.on(this.update.bind(this));
      this.update();
   }

   update() {
      const permanent = G.save.state.permanentElements.get(this._elementSymbol);
      const thisRun = G.save.state.elements.get(this._elementSymbol);
      if (permanent && hasPermanentElementUpgrade(this._elementSymbol, G.save.state)) {
         this._redCircle?.toggle(true);
      } else if (thisRun && typeof Config.Elements.get(this._elementSymbol) === "string" && thisRun.amount > 0) {
         this._redCircle?.toggle(true);
      } else {
         this._redCircle?.toggle(false);
      }
      this._content.visible = !!permanent || !!thisRun;
   }

   destroy(options?: DestroyOptions): void {
      super.destroy(options);
   }

   toggleSelect(selected: boolean) {
      if (selected) {
         this._frame.texture = G.textures.get("Misc/ElementFrameSelected")!;
         this._frame.tint = 0xfdcb6e;
         if (!this._content.visible) {
            playSound("error");
            showError($t(L.ElementNotDiscoveredYet));
         } else {
            playSound("click");
            showPanel(ElementModal, { symbol: this._elementSymbol }, { dismissible: true });
         }
      } else {
         this._frame.texture = G.textures.get("Misc/ElementFrame")!;
         this._frame.tint = this._tint;
      }
   }
}
