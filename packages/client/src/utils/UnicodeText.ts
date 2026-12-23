import { containsNonASCII } from "@project/shared/src/utils/Helper";
import { BitmapText, Container, type ObservablePoint, Text, type TextStyleOptions } from "pixi.js";
import { Fonts } from "../assets";

export interface IUnicodeTextStyle {
   fontName: string;
   fontSize: number;
   tint: number;
   letterSpacing?: number;
}

export class UnicodeText extends Container {
   private _text?: Text;
   private _bitmapText?: BitmapText;

   private readonly _style: IUnicodeTextStyle;

   constructor(
      text: string,
      style: IUnicodeTextStyle,
      private readonly _fallbackStyle: TextStyleOptions = {},
   ) {
      super();
      this._style = { ...style };
      this.createText(text);
   }

   private createText(text: string): void {
      const { fontName, tint, ...style } = this._style;
      if (containsNonASCII(text)) {
         // Bold is a separate bitmap font, but only a weight of the normal font
         const isBold = fontName === Fonts.SpaceshipIdleBold;
         this._text = new Text({
            text,
            style: {
               ...this._fallbackStyle,
               ...style,
               fontFamily: [isBold ? Fonts.SpaceshipIdle : fontName, "sans-serif"],
               fontWeight: isBold ? "bold" : "normal",
               fill: tint,
            },
         });
         this.addChild(this._text);
      } else {
         this._bitmapText = new BitmapText({ text, style: { ...style, fontFamily: fontName }, tint });
         this.addChild(this._bitmapText);
      }
   }

   public get size(): number {
      if (this._text) {
         return this._text.style.fontSize as number;
      }
      if (this._bitmapText) {
         return this._bitmapText.style.fontSize;
      }
      throw new Error("UnicodeText: No Text or BitmapText!");
   }

   public set size(size: number) {
      this._style.fontSize = size;
      if (this._text) {
         this._text.style.fontSize = size;
      }
      if (this._bitmapText) {
         this._bitmapText.style.fontSize = size;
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

   public override set tint(tint: number) {
      this._style.tint = tint;
      if (this._text) {
         this._text.style.fill = tint;
      }
      if (this._bitmapText) {
         this._bitmapText.tint = tint;
      }
   }
}
