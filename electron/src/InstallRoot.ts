import path from "node:path";
import { app } from "electron";

/**
 * Returns the directory that contains the application and its game folder. On macOS the executable is inside the .app
 * bundle, so this is the directory that contains the bundle.
 */
export function getInstallRoot(): string {
   const executablePath = app.getPath("exe");
   if (process.platform !== "darwin") {
      return path.dirname(executablePath);
   }

   let current = path.dirname(executablePath);
   while (path.extname(current).toLowerCase() !== ".app") {
      const parent = path.dirname(current);
      if (parent === current) {
         throw new Error(`The macOS executable is not inside an app bundle: ${executablePath}`);
      }
      current = parent;
   }
   return path.dirname(current);
}
