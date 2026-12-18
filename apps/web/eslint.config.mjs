import config from "@argos/config/eslint";

// `next-env.d.ts` lo genera Next en cada build ("This file should not be edited")
// y usa triple-slash references: lo excluimos del lint de la web.
export default [...config, { ignores: ["next-env.d.ts"] }];
