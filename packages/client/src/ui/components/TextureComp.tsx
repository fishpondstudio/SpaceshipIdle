import { SCALE_MODES } from "pixi.js";
import { G } from "../../utils/Global";
import { pxToRem } from "../common/UIScaling";

export function TextureComp({
   name,
   width,
   height,
   ...attrs
}: {
   /** In pixels at 100% UI scale, like `height` */
   width?: number;
   name: string;
   height?: number;
} & React.HTMLAttributes<HTMLDivElement>): React.ReactNode {
   const { style, ...rest } = attrs;
   const spriteStyle = getTextureSpriteStyle(name, width, height, style);
   if (!spriteStyle) {
      return null;
   }
   return <div style={spriteStyle} {...rest}></div>;
}

export function getTextureSpriteStyle(
   name: string,
   width?: number,
   height?: number,
   style?: React.CSSProperties,
): React.CSSProperties | null {
   const texture = G.textures.get(name);
   if (!texture) {
      return null;
   }
   const scale = width ? width / texture.width : height ? height / texture.height : 1;
   const isPixel = texture.baseTexture.scaleMode === SCALE_MODES.NEAREST;
   if (isPixel && !Number.isInteger(scale)) {
      console.error(`TextureComp: Pixel texture (${name}) should have integer scale!`);
   }
   const spriteStyle: React.CSSProperties = {
      ...style,
      backgroundImage: `url("${G.atlasUrl.get(name)}")`,
      width: pxToRem(texture.width * scale),
      height: pxToRem(texture.height * scale),
      backgroundPosition: `${pxToRem(-texture.frame.x * scale)} ${pxToRem(-texture.frame.y * scale)}`,
      backgroundSize: `${pxToRem(texture.baseTexture.width * scale)} ${pxToRem(texture.baseTexture.height * scale)}`,
      imageRendering: isPixel ? "pixelated" : "auto",
   };
   return spriteStyle;
}
