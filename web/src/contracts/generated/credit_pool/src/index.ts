import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CA6CBLGN6B2UOFG56CSZYTXQDRHRTB7KDQBYEAVMJ25XDHJL7FPYZVSX",
  },
} as const;