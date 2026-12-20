import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDHZLRTQTTPLELNECCU6EFIA62F4AQ4N4CW4TOQNIGA5GCUHWCBX7YXW",
  },
} as const;