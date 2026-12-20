import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CD6RZWQJSXUDP4LBDYFJ6AHD5GT35GYOSWMBB77A5M7JNLQ7YIU5HXYM",
  },
} as const;