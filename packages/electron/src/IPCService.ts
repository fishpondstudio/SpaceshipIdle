import path from "node:path";
import { app, type BrowserWindow, shell } from "electron";
import { close, ensureDir, fsync, open, readFile, rename, unlink, writeFile } from "fs-extra";
import { compressToUint8Array } from "lz-string";
import { getGameSavePath, getLocalGameSavePath, type SteamClient } from ".";

export class IPCService {
   private _client: SteamClient;
   private _mainWindow: BrowserWindow;
   public onCloseFailed: ((error: string) => void) | null = null;

   constructor(steam: SteamClient, mainWindow: BrowserWindow) {
      this._client = steam;
      this._mainWindow = mainWindow;
   }

   public async fileWrite(name: string, content: string): Promise<void> {
      await writeFileSafely(this.getSavePath(name), compressToUint8Array(content));
   }

   public async fileWriteBytes(name: string, content: Uint8Array): Promise<void> {
      if (content.byteLength <= 0) return;
      await writeFileSafely(this.getSavePath(name), content);
   }

   /** Returns undefined only if the file does not exist */
   public async fileReadBytes(name: string): Promise<Uint8Array | undefined> {
      try {
         return await readFile(this.getSavePath(name));
      } catch (error) {
         if (isMissing(error)) {
            return undefined;
         }
         throw error;
      }
   }

   public async fileDelete(name: string): Promise<void> {
      try {
         await unlink(this.getSavePath(name));
      } catch (error) {
         if (!isMissing(error)) {
            throw error;
         }
      }
   }

   private getSavePath(name: string): string {
      return path.join(getGameSavePath(), this.getSteamId(), name);
   }

   public openUrl(url: string): void {
      shell.openExternal(url);
   }

   public getSteamId(): string {
      return this._client.localplayer.getSteamId().steamId64.toString();
   }

   public async getAuthSessionTicket(): Promise<string> {
      return (await this._client.auth.getAuthTicketForWebApi("")).getBytes().toString("hex");
   }

   public getAppId(): number {
      return this._client.utils.getAppId();
   }

   public getBetaName(): string {
      return this._client.apps.currentBetaName() ?? "";
   }

   public openMainSaveFolder(): void {
      shell.openPath(path.join(getGameSavePath(), this.getSteamId()));
   }

   public openBackupSaveFolder(): void {
      // Backups are written next to the main save
      this.openMainSaveFolder();
   }

   public openLogFolder(): void {
      shell.openPath(getLocalGameSavePath());
   }

   public enterFullScreen(): void {
      this._mainWindow.setFullScreen(true);
   }

   public exitFullScreen(): void {
      this._mainWindow.setFullScreen(false);
   }

   public unlockAchievement(key: string): boolean {
      return this._client.achievement.activate(key);
   }

   public closeFailed(error: string): void {
      this.onCloseFailed?.(error);
   }

   public quit(): void {
      app.exit(0);
   }
}

function isMissing(error: unknown): boolean {
   return (error as NodeJS.ErrnoException).code === "ENOENT";
}

/** Replaces the file in one step, so that a crash or a full disk cannot leave half a file behind */
async function writeFileSafely(filePath: string, content: Uint8Array): Promise<void> {
   const tempPath = `${filePath}.tmp`;
   await ensureDir(path.dirname(filePath));
   const file = await open(tempPath, "w");
   try {
      await writeFile(file, content);
      await fsync(file);
   } finally {
      await close(file);
   }
   for (let retries = 5; ; retries--) {
      try {
         await rename(tempPath, filePath);
         return;
      } catch (error) {
         if (retries <= 0) {
            throw error;
         }
         // On Windows, a virus scanner or Steam Cloud can hold the file open for a moment
         await new Promise((resolve) => setTimeout(resolve, 100));
      }
   }
}
