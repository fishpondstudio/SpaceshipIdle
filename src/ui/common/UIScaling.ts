// The root font size is 10px at 100%, so sizes are written as a tenth of their pixels at 100%

export function applyUiScale(uiScale: number): void {
   document.documentElement.style.setProperty("font-size", `${62.5 * uiScale}%`);
}

/** A size in pixels at 100%, as a size that follows the UI scale */
export function pxToRem(px: number): string {
   return `${px / 10}rem`;
}

/** A size in pixels at 100%, as actual pixels on the screen. For code that works with screen coordinates */
export function scalePx(px: number): number {
   return (px / 10) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
}
