import { compressToUint8Array, decompressFromUint8Array } from "lz-string";
import { isSteam, SteamClient } from "../rpc/SteamClient";
import { idbDel, idbGet, idbSet } from "../utils/BrowserStorage";

export type ReadResult =
   | { status: "found"; data: string; getRaw: () => Uint8Array }
   | { status: "missing" }
   | { status: "error"; error: string; raw?: Uint8Array };

export async function readFile(name: string): Promise<ReadResult> {
   try {
      if (isSteam()) {
         const raw = await SteamClient.fileReadBytes(name);
         if (!raw) {
            return { status: "missing" };
         }
         const data = decompress(raw);
         return data
            ? { status: "found", data, getRaw: () => raw }
            : { status: "error", error: `Cannot decompress ${name}`, raw };
      }
      const data = await idbGet<unknown>(name);
      if (data === undefined) {
         return { status: "missing" };
      }
      if (typeof data !== "string" || !data) {
         return { status: "error", error: `${name} is not text` };
      }
      return { status: "found", data, getRaw: () => compress(data) };
   } catch (error) {
      return { status: "error", error: String(error) };
   }
}

export async function writeFile(name: string, data: string): Promise<void> {
   if (isSteam()) {
      await SteamClient.fileWrite(name, data);
      return;
   }
   await idbSet(name, data);
}

export async function deleteFile(name: string): Promise<void> {
   if (isSteam()) {
      await SteamClient.fileDelete(name);
      return;
   }
   await idbDel(name);
}

export function compress(data: string): Uint8Array<ArrayBuffer> {
   return compressToUint8Array(data) as Uint8Array<ArrayBuffer>;
}

export function decompress(raw: Uint8Array): string | null {
   try {
      return decompressFromUint8Array(raw);
   } catch {
      return null;
   }
}
