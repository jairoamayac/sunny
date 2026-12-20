import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDS2TCG27KM3DNJBUTVYDRCMLVVQGWZR347MQA7NZCTT4E5SGWO66Z3E",
  },
} as const;