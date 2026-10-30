export enum ExecutionEnvironment { Bare = 'bare', Standalone = 'standalone', StoreClient = 'storeClient' }

export default {
  executionEnvironment: ExecutionEnvironment.Bare,
  expoConfig: { extra: { apiUrl: (globalThis as any).__API_URL, revenueCatIosKey: '', revenueCatAndroidKey: '' } },
};
