import { ethers } from "ethers";
import config from "./config.json" with { type: "json" };

const { sourceChain, destChain, relayer } = config;

async function main() {
    console.log("Starting Cross-Chain Relay Node...");

    // 1. Setup Providers
    const sourceProvider = new ethers.JsonRpcProvider(sourceChain.rpcUrl);
    const destProvider = new ethers.JsonRpcProvider(destChain.rpcUrl);

    // 2. Setup Relayer Wallet for Destination Chain
    const relayerWallet = new ethers.Wallet(relayer.dest.privateKey, destProvider);
    console.log(`Relayer address (Dest): ${relayerWallet.address}`);

    const sourceAbi = ["event Lock(address indexed sender, uint256 amount, address destChainAddress, uint256 nonce)"];
    const sourceContract = new ethers.Contract(sourceChain.contractAddress, sourceAbi, sourceProvider);

    const userNounce = new Map();

    // 4. Listen for Lock events
    console.log(`Listening for Lock events on contract: ${sourceChain.contractAddress}`);

    sourceContract.on("Lock", async (sender, amount, destChainAddress, nonce, event) => {
        console.log(`\n[Event Detected] Lock event received:`);
        console.log(`  Sender: ${sender}`);
        console.log(`  Amount: ${ethers.formatEther(amount)} ETH`);
        console.log(`  Dest Address: ${destChainAddress}`);
        console.log(`  Nonce: ${nonce}`);

        if (userNounce.has(sender)) {
            userNounce[sender]++;
        } else {
            userNounce[sender] = 1;
        }

        if (nonce !== String(userNounce[sender])) {
            console.log(`Sender ${sender} nonce iscorrect, wanted ${userNounce[sender]}, get ${nonce}`);
        }

        try {

            // 6. Initiate Transaction on Destination Chain
            console.log(`  Initiating transfer to ${destChainAddress} on destination chain...`);

            const tx = {
                to: destChainAddress,
                value: amount, // Transfer the same amount locked
            };

            const txResponse = await relayerWallet.sendTransaction(tx);
            console.log(`  Transaction sent! Hash: ${txResponse.hash}`);

            const receipt = await txResponse.wait();
            console.log(`  Transaction confirmed in block ${receipt.blockNumber}`);

        } catch (error) {
            console.error("  [Error] Failed to process cross-chain transfer:", error);
        }
    });

    // Keep the process alive
    process.stdin.resume();
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
