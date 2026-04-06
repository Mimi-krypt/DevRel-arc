import { generateSummary, formatSummary } from "./arbitrage";

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log("Usage: npx tsx src/arbitrage/index.ts <TOKEN> [TOKEN2] [TOKEN3] ...");
    console.log("Example: npx tsx src/arbitrage/index.ts BTC ETH SOL");
    process.exit(1);
  }

  const tokens = args.map((t) => t.toUpperCase());

  console.log(`\nScanning ${tokens.length} token(s) across CEXs and DEXs...\n`);

  for (const token of tokens) {
    try {
      const summary = await generateSummary(token);
      console.log(formatSummary(summary));
      console.log("");
    } catch (err) {
      console.error(`Error scanning ${token}:`, err);
    }
  }
}

main();
