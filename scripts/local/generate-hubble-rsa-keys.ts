import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Utility Script: Generate RS256 RSA Keypair for Hubble Money SSO Token Signing
 * Stores keys in `scripts/local/keys/` and provides configuration instructions.
 */
function generateHubbleKeys() {
  const outputDir = path.join(__dirname, 'keys');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const privateKeyPath = path.join(outputDir, 'private_key.pem');
  const publicKeyPath = path.join(outputDir, 'public_key.pem');

  if (fs.existsSync(privateKeyPath) && fs.existsSync(publicKeyPath)) {
    console.log('✅ Hubble RSA Keypair already exists in:', outputDir);
    console.log('Private Key:', privateKeyPath);
    console.log('Public Key:', publicKeyPath);
    return;
  }

  console.log('🔑 Generating 2048-bit RS256 Keypair for Hubble Money SSO...');

  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },
  });

  fs.writeFileSync(privateKeyPath, privateKey, 'utf8');
  fs.writeFileSync(publicKeyPath, publicKey, 'utf8');

  console.log('🎉 Successfully generated Hubble RSA Keys!');
  console.log('--------------------------------------------------');
  console.log('📁 Private Key saved to:', privateKeyPath);
  console.log('📁 Public Key saved to :', publicKeyPath);
  console.log('--------------------------------------------------');
  console.log('📋 NEXT STEPS FOR HUBBLE INTEGRATION PORTAL:');
  console.log('1. Log into Hubble Partner Portal: https://integrations.myhubble.money/');
  console.log('2. Go to SSO Settings & paste the contents of `public_key.pem`.');
  console.log('3. Copy your `HUBBLE_CLIENT_ID` and `HUBBLE_APP_SECRET` into `cikka-backend/.env`.');
  console.log('4. Copy `private_key.pem` contents into `HUBBLE_RSA_PRIVATE_KEY` in `cikka-backend/.env`.');
  console.log('--------------------------------------------------');
}

generateHubbleKeys();
