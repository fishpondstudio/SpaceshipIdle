import path from "node:path";
import { type Client, init, shutdown } from "@fishpondstudio/steamworks.js";
import { app, BrowserWindow, dialog, ipcMain, Menu } from "electron";
import { ensureDirSync, existsSync, renameSync } from "fs-extra";
import { getInstallRoot } from "./InstallRoot";
import { IPCService } from "./IPCService";

export type SteamClient = Omit<Client, "init" | "runCallbacks">;

const ProductName = "SpaceshipIdle";
const DisplayName = "Spaceship Idle";

app.commandLine.appendSwitch("enable-logging", "file");

ensureDirSync(getLocalGameSavePath());
ensureDirSync(getGameSavePath());

const logPath = path.join(getLocalGameSavePath(), `${ProductName}.log`);
if (existsSync(logPath)) {
   renameSync(logPath, path.join(getLocalGameSavePath(), `${ProductName}-prev.log`));
}

app.commandLine.appendSwitch("log-file", logPath);
app.commandLine.appendSwitch("enable-experimental-web-platform-features");

export function getGameSavePath(): string {
   return path.join(app.getPath("appData"), `${ProductName}Saves`);
}

export function getLocalGameSavePath(): string {
   return path.join(app.getPath("appData"), `${ProductName}Local`);
}

export const MIN_WIDTH = 1136;
export const MIN_HEIGHT = 640;

// Leaves enough time for a peace treaty that is being applied and for the final save
const CLOSE_TIMEOUT = 10_000;

const createWindow = async () => {
   try {
      const steam = init();

      // if (app.isPackaged && steam.apps.currentBetaName() !== "beta") {
      //    dialog.showErrorBox(
      //       "Switch To Beta Branch",
      //       "Play testing requires switching to the beta branch on Steam first",
      //    );
      //    quit();
      // }

      const mainWindow = new BrowserWindow({
         webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            devTools: !app.isPackaged,
            backgroundThrottling: false,
         },
         minHeight: MIN_HEIGHT,
         minWidth: MIN_WIDTH,
         show: false,
         backgroundColor: "#000000",
      });

      const service = new IPCService(steam, mainWindow);
      ipcMain.handle("__RPCCall", (_e, method: keyof IPCService, args) => {
         // @ts-expect-error
         return service[method].apply(service, args);
      });

      mainWindow.removeMenu();
      mainWindow.maximize();
      mainWindow.show();

      const params = new URLSearchParams();
      if (app.isPackaged) {
         const gameIndex = path.join(getInstallRoot(), "game", "index.html");
         if (!existsSync(gameIndex)) {
            throw new Error(`Game content is missing: ${gameIndex}`);
         }
         await mainWindow.loadFile(gameIndex, { search: params.toString() });
      } else {
         await mainWindow.loadURL(`http://localhost:5173/?${params.toString()}`);
         mainWindow.webContents.openDevTools();
      }

      if (steam.utils.isSteamRunningOnSteamDeck()) {
         mainWindow.setFullScreen(true);
      }

      handleClose(mainWindow, service);
   } catch (error) {
      dialog.showErrorBox("Failed to Start Game", String(error));
      quit();
   }
};

function handleClose(mainWindow: BrowserWindow, service: IPCService): void {
   let isClosing = false;
   let timeout: NodeJS.Timeout | undefined;

   const saveAndQuit = () => {
      timeout = setTimeout(async () => {
         if (await confirmQuitWithoutSaving("The game is taking too long to save.", "Keep Waiting")) {
            service.quit();
         } else {
            saveAndQuit();
         }
      }, CLOSE_TIMEOUT);
      mainWindow.webContents.send("close");
   };

   const confirmQuitWithoutSaving = async (message: string, cancel: string) => {
      const { response } = await dialog.showMessageBox(mainWindow, {
         type: "warning",
         title: DisplayName,
         message,
         detail: "If you exit now, you will lose your progress since the last save.",
         buttons: [cancel, "Exit Without Saving"],
         defaultId: 0,
         cancelId: 0,
      });
      return response === 1;
   };

   service.onCloseFailed = async (error) => {
      clearTimeout(timeout);
      if (await confirmQuitWithoutSaving(`The game could not be saved: ${error}`, "Return to Game")) {
         service.quit();
      } else {
         isClosing = false;
      }
   };

   mainWindow.on("close", async (e) => {
      e.preventDefault();
      if (isClosing) {
         return;
      }
      isClosing = true;
      const { response } = await dialog.showMessageBox(mainWindow, {
         type: "info",
         title: `Exit ${DisplayName}`,
         message: `Save the game and exit ${DisplayName}?`,
         buttons: ["Save and Exit", "Cancel"],
         defaultId: 0,
         cancelId: 1,
      });
      if (response === 0) {
         saveAndQuit();
      } else {
         isClosing = false;
      }
   });
}

Menu.setApplicationMenu(null);

app.on("ready", createWindow);

app.on("window-all-closed", () => {
   quit();
});

function quit() {
   shutdown();
   app.quit();
}
