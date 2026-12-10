import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.atstack.linguoquest',
  appName: 'LinguoQuest',
  webDir: 'dist',
  android: {
    backgroundColor: '#f8fafc',
    allowMixedContent: false,
  },
};

export default config;
