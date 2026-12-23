import { Image, type ImageProps } from "@mantine/core";
import { useEffect, useRef } from "react";
import { ElementCard } from "../scenes/ElementCard";
import { extractCanvas } from "../utils/ExtractCanvas";
import type { ElementSymbol } from "./PeriodicTable";

const elementImages = new Map<string, Blob>();

export function getElementImage(symbol: ElementSymbol, color: number): Promise<Blob> {
   const key = `${symbol}:${color}`;
   const cached = elementImages.get(key);
   if (cached) {
      return Promise.resolve(cached);
   }
   return new Promise((resolve, reject) => {
      const card = new ElementCard(symbol, color, 1);
      const canvas = extractCanvas(card);
      canvas.toBlob?.((blob) => {
         if (blob) {
            elementImages.set(key, blob);
            resolve(blob);
         } else {
            reject(new Error(`Failed to generate image for ${symbol}`));
         }
      }, "image/png");
   });
}

export function ElementImageComp({
   symbol,
   color,
   ...props
}: ImageProps & { symbol: ElementSymbol; color: number }): React.ReactNode {
   const image = useRef<HTMLImageElement>(null);
   useEffect(() => {
      getElementImage(symbol, color).then((blob) => {
         if (image.current && blob) {
            image.current.src = URL.createObjectURL(blob);
         }
      });
   }, [symbol, color]);
   return <Image ref={image} {...props} />;
}
