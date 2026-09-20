const Purchases = {
  async configure() {}, async logIn() {},
  async getOfferings() { return { current: { availablePackages: [] } }; },
  async purchasePackage() {}, async restorePurchases() {},
};
export default Purchases;
export type PurchasesPackage = { identifier: string; product: { title: string; priceString: string } };
