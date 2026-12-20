import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CD4BUFFBBFBPRYVE6KCXMHTO4NUQJJVKFJYPTRII34XWYDUERRLBTNTI",
  },
} as const;