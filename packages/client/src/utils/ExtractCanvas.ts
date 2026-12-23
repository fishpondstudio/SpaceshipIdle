import { type Container, unpremultiplyAlpha } from "pixi.js";
import { G } from "./Global";

// `extract.canvas` keeps the colors multiplied by alpha, which darkens semi-transparent pixels
export function extractCanvas(target: Container): HTMLCanvasElement {
   const { pixels, width, height } = G.pixi.renderer.extract.pixels(target);
   unpremultiplyAlpha(pixels);

   const canvas = document.createElement("canvas");
   canvas.width = width;
   canvas.height = height;
   const context = canvas.getContext("2d");
   if (context) {
      const image = context.createImageData(width, height);
      image.data.set(pixels);
      context.putImageData(image, 0, 0);
   }
   return canvas;
}
