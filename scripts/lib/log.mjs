// Saída das CLIs (aparece no log do GitHub Actions). Centralizado para não confundir com depuração.
export const info = (message) => process.stdout.write(`${message}\n`);
export const warn = (message) => process.stderr.write(`⚠️ ${message}\n`);
export const fail = (err) => process.stderr.write(`❌ ${err?.stack ?? err}\n`);
