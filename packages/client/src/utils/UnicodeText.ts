import { containsNonASCII } from "@project/shared/src/utils/Helper";
import {
   BitmapText,
   Container,
   type IBitmapTextStyle,
   type ITextStyle,
   type ObservablePoint,
   Text,
   type TextStyle,
} from "pixi.js";
import { Fonts } from "../assets";

export class UnicodeText extends Container {
   private _text?: Text;
   private _bitmapText?: BitmapText;

   private readonly _style: Partial<IBitmapTextStyle>;

   constructor(
      text: string,
      style: Partial<IBitmapTextStyle> = {},
      private readonly _fallbackStyle: Partial<TextStyle> = {},
   ) {
      super();
      this._style = { ...style };
      this.createText(text);
   }

   private createText(text: string): void {
      const style = this._style;
      if (containsNonASCII(text)) {
         const textStyle: Partial<ITextStyle> = { ...this._fallbackStyle, ...style };
         if (style.fontName) {
            // Bold is a separate bitmap font, but only a weight of the normal font
            const isBold = style.fontName === Fonts.SpaceshipIdleBold;
            textStyle.fontFamily = [isBold ? Fonts.SpaceshipIdle : style.fontName, "sans-serif"];
            textStyle.fontWeight = isBold ? "bold" : "normal";
         }
         if (style.tint) {
            if (typeof style.tint === "number") {
               textStyle.fill = style.tint;
            } else {
               console.warn("UnicodeText: `style.tint` should be a number, but got", style.tint);
            }
         }
         this._text = new Text(text, textStyle);
         this.addChild(this._text);
      } else {
         this._bitmapText = new BitmapText(text, style);
         this.addChild(this._bitmapText);
      }
   }

   public get size(): number {
      if (this._text) {
         return this._text.style.fontSize as number;
      }
      if (this._bitmapText) {
         return this._bitmapText.fontSize;
      }
      throw new Error("UnicodeText: No Text or BitmapText!");
   }

   public set size(size: number) {
      this._style.fontSize = size;
      if (this._text) {
         this._text.style.fontSize = size;
      }
      if (this._bitmapText) {
         this._bitmapText.fontSize = size;
      }
   }

   public get anchor(): ObservablePoint {
      if (this._text) {
         return this._text.anchor;
      }
      if (this._bitmapText) {
         return this._bitmapText.anchor;
      }
      throw new Error("UnicodeText: No Text or BitmapText!");
   }

   public set text(text: string) {
      // Bitmap fonts only have ASCII characters, so the type of text can change with its content
      if (containsNonASCII(text) !== !!this._text) {
         const { x, y } = this.anchor;
         this._text?.destroy();
         this._bitmapText?.destroy();
         this._text = undefined;
         this._bitmapText = undefined;
         this.createText(text);
         this.anchor.set(x, y);
         return;
      }
      if (this._text) {
         this._text.text = text;
      }
      if (this._bitmapText) {
         this._bitmapText.text = text;
      }
   }

   public set tint(tint: number) {
      this._style.tint = tint;
      if (this._text) {
         this._text.style.fill = tint;
      }
      if (this._bitmapText) {
         this._bitmapText.tint = tint;
      }
   }
}
