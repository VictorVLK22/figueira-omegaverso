import { randomBytes, scryptSync } from "node:crypto";
const salt = randomBytes(18).toString("hex");
const password = randomBytes(18).toString("base64url");
console.log("Credencial gerada (entregue apenas ao destinatário):", password);
console.log(
  "Hash para o ambiente:",
  salt + "." + scryptSync(password, salt, 64).toString("hex"),
);
console.log(
  "Sugestão independente para SESSION_SECRET:",
  randomBytes(48).toString("base64url"),
);
