// Local showroom: the production build behind the test stub, with the demo data.
process.env.CRT_DEMO = '1';
process.env.PORT ??= '4200';
console.log(`Demostración (datos ficticios): http://localhost:${process.env.PORT}`);
await import('../e2e/support/gateway.mjs');
