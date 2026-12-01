/**
 * Crée l'empreinte de votre mot de passe JARVIS, à coller dans JARVIS_PASSWORD_HASH.
 * Utilisation : npm run auth:hash -- "votre mot de passe"
 */
import { hashPassword } from "../src/lib/auth/password";

const password = process.argv[2];
if (!password) {
  console.error('Utilisation : npm run auth:hash -- "votre mot de passe"');
  process.exit(1);
}
hashPassword(password)
  .then((hash) => {
    console.log("\nCopiez cette ligne dans .env.local (et dans Vercel) :\n");
    console.log(`JARVIS_PASSWORD_HASH=${hash}\n`);
  })
  .catch((err: Error) => {
    console.error(err.message);
    process.exit(1);
  });
