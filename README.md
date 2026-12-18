<img src="assets/mark.svg" width="44" height="44" alt="">

# Opcodes in the Bag

Start at **00 / 10** for an introduction to spending paths, then follow one bitcoin through ten scenarios. The numbered links run from `#guide/0` through `#guide/10`.

Open [index.html](index.html) directly in a browser. Use the arrow keys on desktop or scroll vertically on a phone. Start with pay to public key, then try key and script hashes, SegWit, Taproot and P2MR. Switch between **At rest** and **Spend** and vary the hypothetical attack speed for each example.

The theme follows your device by default. Choose **Light** or **Dark** in the header to save a preference in this browser. Choose **System** to follow the device again.

The **Explorer** starts with **Opcodes in the Bag** beside Waystone and a slow attack on secp256k1. Its three paths use secp256k1 alone, SHRINCS alone, and secp256k1 with P-521. Hashcover is also available in the output menu. Use **Edit paths** to customize a P2MR example. The editor and diagram show single signatures first, then pairs, then the triple. Even paths using the same signature scheme have distinct keys. Editing the set models a new output.

Select **Compare rules** in the Explorer or on slides 07 and 09. Both proposals allow a SHRINCS backup. The [Hashcover draft](https://github.com/bitcoin-hashcover/bips/blob/p2mr-checkshrincs/bip-checkshrincs.md) adds SHRINCS opcodes to tapscript, where a script can also require a k1 signature. [Waystone](https://delvingbitcoin.org/t/waystone-bitcoin-cryptography-upgrade-proposal/3789) uses a public-key prefix with existing signature opcodes. It permits k1 only in a hybrid. P-521 and SHRINCS can each stand alone.

Slide 09 compares all seven combinations of these three signature schemes. Each example wallet uses one path per supported combination. A wallet can use a combination more than once or leave it out. Start with a slow attack on both curves, then change the attack speed or the curves under attack independently. Both settings carry over when you switch wallets. Slide 10 asks you to find the cheapest path that prevents a race on a fresh output as the hypothetical attacker gets faster or gains the ability to forge both curves.

Each path shows the estimated transaction fee for using that path. Select **5 sat/vB** to see the assumptions. We use one input and two P2WPKH outputs for payment and change. For P2MR we count the selected script, signatures and a proof in a balanced tree, with shorter proofs first. The estimates use stateless SHRINCS signatures. Fee estimates are independent of the attack scenarios.

Choose **Compare privacy** on the introduction, Taproot, P2MR or Explorer screen. The example shows how eight wallets could share an output type even when they use different signing rules. A shared format could avoid a second broad migration. Adding a new path to an existing coin still requires a spend.

## Static files

The site runs offline. A static host only needs `index.html`, `style.css`, `model.js`, `guide.js`, `app.js` and `assets/`. There is no build step. The bundled [Inter](https://github.com/rsms/inter) Latin variable font is distributed under the [SIL Open Font License](assets/inter-ofl.txt).

## Link previews

The walkthrough and Explorer share the same preview because the part of the URL after `#` stays in the browser. The static tags in [index.html](index.html) list the wide PNG first and a square alternative for apps that support it. X uses the wide image.

To update the artwork, edit [tools/share.html](tools/share.html) and run `bun tools/share.js` with Chrome or Chromium installed. Set `CHROME` to the executable path if needed. Commit both PNGs in `assets/`. Changing the domain also requires updating the canonical and social URLs in [index.html](index.html).

## Model

[model.js](model.js) defines the output examples, attack assumptions and outcomes. [guide.js](guide.js) defines the examples shown in the walkthrough. Both views use the same evaluation function. Run `bun test` to check the model.

Each path requires every listed signature. Either party can authorize a spend if they can satisfy any one path. The model tracks prior exposure separately from the owner's chosen spend. A competing spend is possible only when the attacker knows the full path and can satisfy it in time. The two priced examples also compare marginal cost with the value at stake.

The attack times and prices are invented examples. **Fast** means under about 10 minutes per key and **Slow** means days to months. The Explorer uses 5 minutes and 1 week respectively for secp256k1 alone or both curves in parallel. The examples make no prediction about the timing or relative likelihood of a classical or quantum attack. **Sources** explains the model’s limits and links to the proposals as reviewed on December 18, 2026. Opcodes in the Bag is a hypothetical combination of signature checks.

Created in [T3 Code](https://t3.codes).
