export {};

declare global {
  interface Window {
    Theme?: {
      get(): string;
      set(value: string): void;
    };
    PAGE_PATHS?: boolean;
    FALCOON?: {
      stripeAccount?: string;
      paypalMerchant?: string;
      top?: {
        name: string;
        role: string;
        about: string;
        photo: string;
        brand: string;
        experience: string;
        place: string;
        mine: boolean;
      };
    };
  }
}
