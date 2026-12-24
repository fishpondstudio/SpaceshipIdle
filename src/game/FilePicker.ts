/** Returns null if the player cancels */
export async function pickFile(): Promise<Uint8Array | null> {
   const file = await openFile();
   return file ? new Uint8Array(await file.arrayBuffer()) : null;
}

async function openFile(): Promise<File | null> {
   if (typeof window.showOpenFilePicker === "function") {
      try {
         const [fileHandle] = await window.showOpenFilePicker();
         return await fileHandle.getFile();
      } catch (error) {
         return ignoreCancel(error);
      }
   }
   return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.hidden = true;
      const finish = () => {
         input.remove();
         resolve(input.files?.[0] ?? null);
      };
      input.addEventListener("cancel", finish, { once: true });
      input.addEventListener("change", finish, { once: true });
      document.body.append(input);
      input.click();
   });
}

export async function saveToFile(name: string, data: Uint8Array): Promise<void> {
   const content = data as Uint8Array<ArrayBuffer>;
   if (typeof window.showSaveFilePicker === "function") {
      try {
         const fileHandle = await window.showSaveFilePicker({ suggestedName: name });
         const writable = await fileHandle.createWritable();
         await writable.write(content);
         await writable.close();
      } catch (error) {
         ignoreCancel(error);
      }
      return;
   }
   const url = URL.createObjectURL(new Blob([content], { type: "application/octet-stream" }));
   const link = document.createElement("a");
   link.href = url;
   link.download = name;
   document.body.append(link);
   link.click();
   link.remove();
   // Give the browser time to consume the URL before releasing it
   window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function ignoreCancel(error: unknown): null {
   if (error instanceof DOMException && error.name === "AbortError") {
      return null;
   }
   throw error;
}
