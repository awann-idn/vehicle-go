const whatsapp = (process.env.EXPO_PUBLIC_CS_WHATSAPP ?? '').replace(/\D/g, '');
const email = (process.env.EXPO_PUBLIC_CS_EMAIL ?? '').trim();

export const CS_WHATSAPP_NUMBER = whatsapp;
export const CS_EMAIL = email || 'support@vehigo.id';

export function hasCustomerServiceWhatsApp(): boolean {
  return /^\d{8,15}$/.test(whatsapp);
}

export function customerServiceWhatsAppUrl(message: string): string {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
}
