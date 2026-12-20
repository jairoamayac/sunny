import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDA6K2CIACAA5IZFWM5YABTHWJGZLX7LZLXOHNQ4RYXH75ZQD262A5HM",
  },
} as const;