export {};

declare global {
  /**
   * Stable WebWindows APIs available to application code. Monaco reads these
   * declarations for syntax-aware completion, parameter hints, and hover docs.
   * Availability still depends on the runtime, permission, and API broker.
   */
  namespace WebWindowsPublicAPI {
    type Unsubscribe = () => void;
    type AdapterId = "browser" | "android" | "windows" | string;
    type PermissionState = "granted" | "prompt" | "denied" | "revoked" | "unknown" | "unsupported";
    type StorageEntryKind = "file" | "directory" | "unknown";

    interface Capability {
      supported: boolean;
      source: string;
      scope?: string;
    }

    interface DeviceRuntimeCapabilities {
      battery: boolean;
      network: boolean;
      display: boolean;
      audio: boolean;
      storage: boolean;
      power: boolean;
      updater: boolean;
    }

    interface DeviceRuntimeInfo {
      runtimeName: "Browser Runtime" | "Dreama Runtime";
      runtimeVersion: string | null;
      bridgeVersion: string | null;
      platform: "browser" | "android" | "windows";
      platformVersion: string | null;
      engine: "browser" | "android-webview" | "webview2" | "unknown";
      engineVersion: string | null;
      deviceClass: "phone" | "tablet" | "desktop" | "laptop" | "unknown";
      native: boolean;
      trusted: boolean;
      capabilities: Readonly<DeviceRuntimeCapabilities>;
    }

    interface DeviceRuntimeError {
      code: string;
      message: string;
      platform: string;
      method: string;
      details: unknown;
    }

    interface DeviceSystemInfo {
      supported: true;
      host: AdapterId;
      platform: string;
      mobile: boolean;
    }

    interface NetworkState {
      supported: true;
      online: boolean;
      connected: boolean;
      internetAvailable: boolean | null;
      transport: "wifi" | "cellular" | "ethernet" | "vpn" | "other" | "unknown" | "none";
      kind: "wifi" | "cellular" | "ethernet" | "offline" | "unknown";
      effectiveType: string | null;
      downlink: number | null;
      rtt: number | null;
      saveData: boolean | null;
      source: string;
    }

    interface BatteryState {
      supported: boolean;
      present: boolean | null;
      level: number | null;
      charging: boolean | null;
      connected: boolean | null;
      source: string;
    }

    interface BrightnessState {
      supported: boolean;
      value: number | null;
      scope: "native" | "visual";
      source: string;
      systemDefault?: boolean;
      reason?: string;
    }

    interface ScreenInfo {
      supported: boolean;
      width: number | null;
      height: number | null;
      pixelRatio: number | null;
      source: string;
    }

    interface VolumeState {
      supported: boolean;
      value: number | null;
      scope: "native" | "page";
      source: string;
      reason?: string;
    }

    interface StorageState {
      supported: boolean;
      usage: number | null;
      quota: number | null;
      source: string;
    }

    interface PowerState {
      supported: boolean;
      source: "ac" | "battery" | "unknown";
      acConnected: boolean | null;
      batteryPresent: boolean | null;
    }

    interface StoragePermission {
      state: PermissionState;
      readable: boolean;
      writable: boolean;
      persisted: boolean;
      revoked: boolean;
    }

    interface StorageVolume {
      id: string;
      name: string;
      kind: "directory";
      permission: StoragePermission;
      source: string;
    }

    interface UnsupportedStorageVolume {
      supported: false;
      source: "unsupported";
      reason: string;
    }

    interface StorageMetadata {
      supported: true;
      name: string;
      kind: StorageEntryKind;
      size: number | null;
      type: string | null;
      lastModified: number | null;
      readable: boolean;
      writable: boolean;
      path: string[];
      source: string;
    }

    interface OpenedStorageFile {
      metadata: StorageMetadata;
      data: ArrayBuffer;
    }

    interface PickDirectoryOptions {
      writable?: boolean;
      replaceVolumeId?: string | null;
    }

    interface DeviceCapabilityMap {
      system: { info: Capability };
      runtime: { info: Capability };
      network: { status: Capability; details: Capability };
      battery: { status: Capability };
      display: { brightness: Capability; screen: Capability };
      audio: { volume: Capability };
      storage: {
        estimate?: Capability;
        directoryPicker?: Capability;
        persistentHandles?: Capability;
        read?: Capability;
        write?: Capability;
      };
      power: { source: Capability };
    }

    interface DeviceSystemAPI {
      /** True when the current adapter can report system information. */
      isSupported(): true;
      /** Describes whether system information is available on this adapter. */
      getCapabilities(): { info: Capability };
      /** Returns the public system information snapshot. */
      getInfo(): DeviceSystemInfo;
    }

    interface DeviceRuntimeAPI {
      /** True when runtime metadata is available. */
      isSupported(): true;
      /** Describes runtime information availability. */
      getCapabilities(): { info: Capability };
      /** Returns the current host runtime and platform details. */
      getInfo(): DeviceRuntimeInfo;
      /** Returns the last adapter error, or null when no error was recorded. */
      getLastError(): DeviceRuntimeError | null;
      /** Refreshes runtime metadata from the active adapter. */
      refresh(): Promise<DeviceRuntimeInfo>;
    }

    interface DeviceNetworkAPI {
      /** True when the active adapter can report network state. */
      isSupported(): true;
      /** Reports status and detail availability separately. */
      getCapabilities(): { status: Capability; details: Capability };
      /** Returns the latest cached network state. */
      getState(): NetworkState;
      /** Refreshes and returns network state. */
      refresh(): NetworkState;
    }

    interface DeviceBatteryAPI {
      /** Checks whether battery data is available in the current runtime. */
      isSupported(): boolean;
      /** Reports whether battery status can be read. */
      getCapabilities(): { status: Capability };
      /** Returns the current sanitized battery snapshot. */
      getState(): BatteryState;
      /** Requests a fresh battery snapshot. Package access requires `device.battery-status.read`. */
      refresh(): Promise<BatteryState>;
    }

    interface DeviceDisplayAPI {
      /** True when the adapter exposes display controls or information. */
      isSupported(): true;
      /** Reports brightness-control and screen-information availability. */
      getCapabilities(): { brightness: Capability; screen: Capability };
      /** Reads the current brightness setting. */
      getBrightness(): Promise<BrightnessState>;
      /** Refreshes and returns the brightness setting. */
      refresh(): Promise<BrightnessState>;
      /** Changes brightness when the active adapter permits it. */
      setBrightness(value: number): Promise<BrightnessState>;
      /** Returns screen dimensions and scale information. */
      getInfo(): ScreenInfo;
    }

    interface DeviceAudioAPI {
      /** True when the adapter exposes volume controls. */
      isSupported(): true;
      /** Reports volume-control availability. */
      getCapabilities(): { volume: Capability };
      /** Returns the current volume state. */
      getVolume(): VolumeState;
      /** Refreshes and returns volume state. */
      refresh(): Promise<VolumeState>;
      /** Changes volume when the active adapter permits it. */
      setVolume(value: number): Promise<VolumeState>;
    }

    /**
     * Device Storage API. It requires an adapter with directory access and
     * explicit read/write permission. It is not part of the current Studio
     * Preview or application capability-broker method set.
     */
    interface DeviceStorageAPI {
      /** Checks whether directory-based storage is supported. */
      isSupported(): boolean;
      /** Reports picker, persistent-handle, and read/write availability. */
      getCapabilities(): DeviceCapabilityMap["storage"];
      /** Returns the current storage estimate and adapter state. */
      getState(): StorageState;
      /** Refreshes and returns storage state. */
      refresh(): Promise<StorageState>;
      /** Lists directory volumes already granted to this application. */
      listVolumes(): Promise<StorageVolume[]>;
      /** Opens the host directory picker. A user gesture may be required. */
      pickDirectory(options?: PickDirectoryOptions): Promise<StorageVolume | UnsupportedStorageVolume>;
      /** Requests read or read/write access to a selected volume. */
      requestPermission(volumeId: string, mode?: "read" | "readwrite"): Promise<StoragePermission>;
      /** Lists entries inside a granted directory volume. */
      listDirectory(volumeId: string, path?: string | string[]): Promise<StorageMetadata[]>;
      /** Reads a file from a granted directory volume. */
      openFile(volumeId: string, path: string | string[]): Promise<OpenedStorageFile>;
      /** Reads metadata for a file or directory in a granted volume. */
      getMetadata(volumeId: string, path?: string | string[]): Promise<StorageMetadata>;
    }

    interface DevicePowerAPI {
      /** Checks whether the adapter can report its power source. */
      isSupported(): boolean;
      /** Describes power-source availability. */
      getCapabilities(): { source: Capability };
      /** Returns the current AC/battery connection state. */
      getState(): PowerState;
    }

    /** Public Device API events emitted by the active adapter. */
    interface DeviceEventMap {
      "webwindows:battery-change": BatteryState;
      "webwindows:network-change": NetworkState;
      "webwindows:storage-change": StorageState;
      "webwindows:display-change": BrightnessState;
      "webwindows:volume-change": VolumeState;
      "webwindows:native-bridge-error": DeviceRuntimeError;
      "webwindows:device-ready": { adapter: AdapterId; runtime: DeviceRuntimeInfo; capabilities: DeviceCapabilityMap };
    }

    /**
     * WebWindows Device API. Browser and native adapters expose different
     * capabilities; check `isSupported()` or `getCapabilities()` before use.
     * In isolated Studio Preview, only the Battery Broker pilot is connected.
     */
    interface DeviceAPI {
      /** Public Device API contract version. */
      readonly version: 1;
      /** System identity and basic information from the active adapter. */
      readonly system: DeviceSystemAPI;
      /** Runtime, platform, engine, and adapter-error information. */
      readonly runtime: DeviceRuntimeAPI;
      /** Network connectivity and connection-quality snapshots. */
      readonly network: DeviceNetworkAPI;
      /** Battery state; package access requires the Battery Broker permission. */
      readonly battery: DeviceBatteryAPI;
      /** Screen information and supported brightness controls. */
      readonly display: DeviceDisplayAPI;
      /** Volume state and supported volume controls. */
      readonly audio: DeviceAudioAPI;
      /** Granted directory volumes, permissions, metadata, and file reads. */
      readonly storage: DeviceStorageAPI;
      /** AC and battery power-source state. */
      readonly power: DevicePowerAPI;
      /** Returns the active browser, Android, or Windows adapter identifier. */
      getAdapter(): AdapterId;
      /** Returns availability information for each device API group. */
      getCapabilities(): DeviceCapabilityMap;
      /** Subscribes to a device state event and returns an unsubscribe function. */
      on<K extends keyof DeviceEventMap>(type: K, callback: (detail: DeviceEventMap[K]) => void): Unsubscribe;
      /** Subscribes to an additional host event; its payload requires application validation. */
      on(type: string, callback: (detail: unknown) => void): Unsubscribe;
      /** Resolves when the device adapter is ready to serve requests. */
      ready(): Promise<DeviceAPI>;
    }

    interface CloudFileType {
      name?: string;
      extensions: string[];
    }

    interface CloudFileDialogOptions {
      title?: string;
      fileTypes?: CloudFileType[];
      extensions?: string[];
      accept?: string;
      multiple?: boolean;
      purpose?: string;
      location?: "public" | "private";
      suggestedName?: string;
      overwrite?: boolean;
    }

    interface CloudResource {
      name: string;
      path: string;
      nodeId: string;
      scope: "public" | "private";
      size?: number;
      mimeType?: string;
      readUrl?: string;
      editorDataUrl?: string;
      saveEndpoint?: string;
      writeUrl?: string;
      overwrite?: boolean;
      revision?: string | null;
    }

    interface CloudFileReadResult {
      blob: Blob;
      revision: string | null;
    }

    /**
     * Cloud File Dialog API. It is available in supported WebWindows host
     * contexts; it is not currently routed through the Studio Preview broker.
     */
    interface CloudFileDialogAPI {
      /** Opens the cloud file picker. `multiple: true` returns an array; otherwise it returns one item. */
      open(options: CloudFileDialogOptions & { multiple: true }): Promise<CloudResource[] | null>;
      open(options: CloudFileDialogOptions & { multiple?: false }): Promise<CloudResource | null>;
      /** Opens the cloud save picker and returns the selected destination. */
      save(options: CloudFileDialogOptions): Promise<CloudResource | null>;
      /** Writes content to a selected cloud resource. `expectedRevision` prevents overwriting a newer version. */
      write(resource: CloudResource, content: BlobPart | Blob, options?: { overwrite?: boolean; expectedRevision?: string }): Promise<CloudResource>;
      /** Reads a selected cloud resource as a Blob. */
      read(resource: CloudResource): Promise<Blob>;
      /** Reads a resource and its revision for optimistic-concurrency editing. */
      readWithRevision(resource: CloudResource): Promise<CloudFileReadResult>;
      /** Opens the save picker and writes the supplied content. */
      saveBlob(options: CloudFileDialogOptions, content: BlobPart | Blob): Promise<CloudResource | null>;
    }

    interface SystemDialogAlertOptions {
      title?: string;
      confirmLabel?: string;
    }

    interface SystemDialogConfirmOptions extends SystemDialogAlertOptions {
      cancelLabel?: string;
    }

    interface SystemDialogPromptOptions extends SystemDialogConfirmOptions {
      defaultValue?: string;
      placeholder?: string;
      inputType?: "text" | "password" | "url" | "email" | "number";
    }

    /**
     * System dialog API. Use this instead of browser `alert`, `confirm`, and
     * `prompt` to keep application interactions inside the WebWindows host.
     */
    interface SystemDialogAPI {
      /** Shows a host alert dialog. */
      alert(message: string, options?: SystemDialogAlertOptions): Promise<void>;
      /** Asks for confirmation and resolves to the user's choice. */
      confirm(message: string, options?: SystemDialogConfirmOptions): Promise<boolean>;
      /** Requests a text value; returns null when the user cancels. */
      prompt(message: string, options?: SystemDialogPromptOptions): Promise<string | null>;
      /** Closes the active host dialog, when one is open. */
      close(): void;
    }

    type GraphicsApplicationActionRequest =
      | {
          targetAppId: "com.aryansoft.webwindows.graphics";
          actionId: "graphics.layer.addShape";
          params: { kind: "rect" | "ellipse" | "line"; x: number; y: number; width: number; height: number; fill: string; stroke: string; strokeWidth: number };
        }
      | {
          targetAppId: "com.aryansoft.webwindows.graphics";
          actionId: "graphics.layer.addText";
          params: { text: string; x: number; y: number; fontSize: number; fill: string };
        }
      | {
          targetAppId: "com.aryansoft.webwindows.graphics";
          actionId: "graphics.selection.delete";
          params: Record<string, never>;
        }
      | {
          targetAppId: "com.aryansoft.webwindows.graphics";
          actionId: "graphics.selection.setProperties";
          params: { x?: number; y?: number; width?: number; height?: number };
        };

    interface ApplicationActionResult {
      applied: true;
      documentId: string;
      revision: number;
    }

    /**
     * Application Actions available to a hosted application session. The
     * current production contract targets the WebWindows Graphics app; Studio
     * Preview does not yet create an Application Actions session.
     */
    interface ApplicationActionsV1 {
      /** True when the host established an Application Actions session. */
      isSupported(): boolean;
      /** Applies one action from the versioned action contract. */
      invoke(request: GraphicsApplicationActionRequest): Promise<ApplicationActionResult>;
    }

    interface WebWindowsNamespace {
      /** Public device services; inspect capabilities before using adapter-specific methods. */
      readonly device: DeviceAPI;
      /** Cloud file selection, revision-aware reads, and writes in supported host contexts. */
      readonly fileDialog: CloudFileDialogAPI;
      /** WebWindows system alert, confirm, prompt, and close dialogs. */
      readonly dialog: SystemDialogAPI;
    }
  }

  interface Window {
    /** WebWindows Public API v1 root. */
    WebWindows: WebWindowsPublicAPI.WebWindowsNamespace;
    /** Versioned Graphics application-action facade, when the host grants this package a session. */
    WebWindowsApplicationActionsV1?: WebWindowsPublicAPI.ApplicationActionsV1;
  }

  /** WebWindows Public API v1 root. */
  var WebWindows: WebWindowsPublicAPI.WebWindowsNamespace;
  /** Versioned application-action facade; requires Manifest v2 `app.actions.invoke` permission. */
  var WebWindowsApplicationActionsV1: WebWindowsPublicAPI.ApplicationActionsV1 | undefined;
}
