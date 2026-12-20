interface CapacitorConfigLike {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
  };
  plugins?: Record<string, Record<string, unknown>>;
}

const config: CapacitorConfigLike = {
  appId: 'vn.fitscience.app',
  appName: 'FitScience VN',
  webDir: 'dist',
  android: {
    backgroundColor: '#0A0D14',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#0A0D14',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0A0D14',
    },
  },
};

export default config;
