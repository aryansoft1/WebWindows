import { PreviewBatteryBroker } from "./preview-battery-broker.js";
import { FunctionServicesBroker } from "../../shared/function-services-broker.js";
import { ScopedAppData } from "../../shared/scoped-app-data.js";

export class PreviewFunctionBroker {
  constructor(options) {
    this.battery = new PreviewBatteryBroker(options);
    const contract = options.contracts.functionServices;
    this.services = contract ? new FunctionServicesBroker({
      ...options,
      contract,
      channelId: this.battery.channelId,
      appData: new ScopedAppData({ scope: "preview:" + options.session.projectUuid, limits: contract.limits })
    }) : null;
  }
  async createLaunchDescriptor() {
    const battery = await this.battery.createLaunchDescriptor();
    return battery.facadeEnabled && this.services
      ? Object.freeze({ ...battery, services: this.services.descriptor() }) : battery;
  }
  handleEnvelope(message) {
    return this.services?.methods.has(message?.method)
      ? this.services.handleEnvelope(message) : this.battery.handleEnvelope(message);
  }
  close(code) { this.services?.close(code); this.battery.close(code); }
  getAudit() { return [...this.battery.getAudit(), ...(this.services?.getAudit() || [])]; }
  getDiagnostics() { return [...this.battery.getDiagnostics(), ...(this.services?.getDiagnostics() || [])]; }
  clearDiagnostics() { this.battery.clearDiagnostics(); this.services?.clearDiagnostics(); }
}
