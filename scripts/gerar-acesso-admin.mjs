#!/usr/bin/env node
// Gera o segredo ADMIN_BOOTSTRAP do Worker de produção: usuário e senha da área da equipe.
// A senha nunca é impressa nem gravada: só sai o hash PBKDF2 (mesmo formato de build/catalog-api.ts).
// Uso (a senha é pedida no terminal, sem aparecer na tela):
//   node scripts/gerar-acesso-admin.mjs carol | npx wrangler secret put ADMIN_BOOTSTRAP -c wrangler.producao.jsonc
// Cada execução gera uma "revisão" nova: ao publicar, o Worker troca a senha e encerra as sessões abertas.
import { webcrypto } from 'node:crypto';
import { createInterface } from 'node:readline';

const username = process.argv[2] || 'admin';
if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) { console.error('Usuário inválido: use letras, números, ponto, hífen ou sublinhado.'); process.exit(1); }

function ask(question) {
  return new Promise((ok) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(question)) process.stderr.write(s); };
    rl.question(question, (answer) => { rl.close(); process.stderr.write('\n'); ok(answer); });
  });
}
const password = process.env.CAROL_ADMIN_SENHA || await ask(`Senha para o usuário ${username}: `);
if (password.length < 10) { console.error('Use uma senha com pelo menos 10 caracteres.'); process.exit(1); }
const salt = webcrypto.randomUUID();
const enc = new TextEncoder();
const key = await webcrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await webcrypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
const hash = [...new Uint8Array(bits)].map((n) => n.toString(16).padStart(2, '0')).join('');
process.stdout.write(JSON.stringify({ username, hash: `${salt}:${hash}`, revision: new Date().toISOString(), mustChange: false }));
