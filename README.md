# Travel Guides

Private interactive travel map booklet. All itinerary content is encrypted locally using AES-256-GCM before publishing (`data/vault.enc.js`).

## Local Workflow
1. Edit plaintext trips under `private-data/` (gitignored).
2. Re-encrypt vault:
   ```bash
   node tools/encrypt-vault.js <username> <password>
   ```
3. Commit and push to update the published site.
