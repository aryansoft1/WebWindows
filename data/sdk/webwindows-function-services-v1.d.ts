export {};

declare global {
  namespace WebWindowsPublicAPI {
    type AppDataValue = null | boolean | number | string | AppDataValue[] | { [key: string]: AppDataValue };
    interface AppDataAPI {
      /** Reads JSON data from this application's own partition. Missing keys return null. */
      get(key: string): Promise<AppDataValue>;
      /** Atomically saves JSON data subject to the application's quota. */
      set(key: string, value: AppDataValue): Promise<void>;
      /** Removes a key from this application's own partition. */
      remove(key: string): Promise<void>;
      /** Lists this application's own keys, sorted by name. */
      keys(): Promise<string[]>;
      /** Clears this application's own partition. */
      clear(): Promise<void>;
    }
    interface WebWindowsNamespace {
      /** Function Services v1. Available only in supported authorized sessions. */
      readonly appData?: AppDataAPI;
    }
    interface CloudResource {
      /** Session facade hint; actual write authority remains with the host resource handle. */
      readonly writable?: boolean;
    }
  }
}
