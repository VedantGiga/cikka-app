/**
 * Launches `@expo/cli start` while defaulting `EXPO_NO_REDIRECT_PAGE=1` for Expo Go
 * sessions so QR codes encode a direct `exp://` URL instead of `/_expo/loading`.
 */
const args = process.argv.slice(2);

if (!args.includes('--dev-client') && process.env.EXPO_NO_REDIRECT_PAGE === undefined) {
  process.env.EXPO_NO_REDIRECT_PAGE = '1';
}

const expoCliPath = require.resolve('expo/bin/cli');
process.argv = [process.argv[0], expoCliPath, 'start', ...args];
require(expoCliPath);

