import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDQ3Z7INRY34JGIQSLP62M32IDSIAMU5KPBNVMF52WPKXB5IJPDLN3WU",
  },
} as const;