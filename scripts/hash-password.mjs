// Usage : node scripts/hash-password.mjs
// Demande un mot de passe sans l'afficher, puis imprime son empreinte bcrypt
// à copier dans la variable PASSWORD_HASH.
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline";

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
// On remplace l'écho du terminal : les caractères tapés ne s'affichent pas.
rl._writeToOutput = (text) => {
  if (text.startsWith("Mot de passe")) process.stdout.write(text);
};

rl.question("Mot de passe : ", async (password) => {
  rl.close();
  process.stdout.write("\n");
  if (password.length < 12) {
    console.error("Le mot de passe doit contenir au moins 12 caractères.");
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  console.log(`Pour Vercel (valeur brute) :\n${hash}\n`);
  // Next.js interprète les $ dans les fichiers .env : il faut les échapper.
  console.log(`Pour .env.local :\nPASSWORD_HASH=${hash.replaceAll("$", "\\$")}`);
});
