import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCEUVJ4TSRXPSEHB4NR3W6U47ZTJENG4QX2YZYPRMKIENVVTZ6LUK26C",
  },
} as const;