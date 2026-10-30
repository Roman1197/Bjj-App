// A browser has no Apple sheet: report unavailable, as the real module does off iOS.
export async function isAvailableAsync() { return false; }
export async function signInAsync(): Promise<never> { throw new Error('Not available in the browser'); }
export const AppleAuthenticationButton = () => null;
export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 };
export const AppleAuthenticationButtonType = { SIGN_IN: 0, CONTINUE: 1, SIGN_UP: 2 };
export const AppleAuthenticationButtonStyle = { WHITE: 0, WHITE_OUTLINE: 1, BLACK: 2 };
