import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCQT4COZ6OEVGWDKXB4VJBHIKQAKGLQYMUAGWR4QDXIW3KB7Y7TSUECS",
  },
} as const;