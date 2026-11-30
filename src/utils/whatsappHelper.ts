import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { emitThemeToast, requestWhatsAppChoice } from '../context/ToastContext';

/**
 * Normalizes any raw phone number string into an international WhatsApp-compatible format.
 * Defaults to country code '91' for standard 10-digit Indian mobile numbers.
 */
export function formatWhatsAppPhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';

  // 10-digit standard Indian mobile number (e.g., 9876543210 -> 919876543210)
  if (digits.length === 10) {
    return `91${digits}`;
  }

  // 11-digit number starting with 0 (e.g., 09876543210 -> 919876543210)
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }

  // 12-digit number already prefixed with 91 (e.g., 919876543210)
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }

  // Any other international number with country code already present
  return digits;
}

/**
 * Detects installed WhatsApp apps on this device.
 * Tests whether regular WhatsApp and WhatsApp Business are installed.
 */
export async function detectInstalledWhatsAppApps(): Promise<{
  hasRegular: boolean;
  hasBusiness: boolean;
}> {
  let hasRegular = false;
  let hasBusiness = false;

  try {
    hasRegular = await Linking.canOpenURL('whatsapp://send').catch(() => false);
  } catch {}

  try {
    hasBusiness = await Linking.canOpenURL('whatsapp-smb://send').catch(() => false);
  } catch {}

  // Also verify stored preference if user previously used or configured WhatsApp Business
  if (!hasBusiness) {
    const stored = await AsyncStorage.getItem('@shilpi_has_whatsapp_business').catch(() => null);
    if (stored === 'true') {
      hasBusiness = true;
    }
  }

  return { hasRegular, hasBusiness };
}

/**
 * Checks whether WhatsApp Business is installed or available on this device.
 */
export async function detectHasWhatsAppBusiness(): Promise<boolean> {
  const { hasBusiness } = await detectInstalledWhatsAppApps();
  return hasBusiness;
}

/**
 * Launches either regular WhatsApp or WhatsApp Business specifically.
 */
export async function launchSpecificWhatsApp(
  appType: 'regular' | 'business',
  cleanPhone: string,
  encodedMsg: string
): Promise<boolean> {
  const queryParam = cleanPhone ? `phone=${cleanPhone}&text=${encodedMsg}` : `text=${encodedMsg}`;

  if (appType === 'business') {
    const businessScheme = `whatsapp-smb://send?${queryParam}`;
    try {
      await Linking.openURL(businessScheme);
      return true;
    } catch {
      if (Platform.OS === 'android') {
        try {
          const androidIntentUrl = `intent://send?${queryParam}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`;
          await Linking.openURL(androidIntentUrl);
          return true;
        } catch {}
      }
      // Fallback to standard whatsapp://
      try {
        await Linking.openURL(`whatsapp://send?${queryParam}`);
        return true;
      } catch {
        emitThemeToast('WhatsApp Business could not be opened.', 'warning', 3000, 'WHATSAPP');
        return false;
      }
    }
  }

  // Regular WhatsApp
  const deepLinkUrl = `whatsapp://send?${queryParam}`;
  const webFallbackUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedMsg}`
    : `https://api.whatsapp.com/send?text=${encodedMsg}`;

  try {
    await Linking.openURL(deepLinkUrl);
    return true;
  } catch {
    try {
      await Linking.openURL(webFallbackUrl);
      return true;
    } catch {
      emitThemeToast('Could not open WhatsApp on this device.', 'warning', 3000, 'WHATSAPP');
      return false;
    }
  }
}

/**
 * Directly opens WhatsApp chat for a specific phone number with a pre-filled template message.
 * - If only WhatsApp is installed -> opens WhatsApp directly without prompting.
 * - If only WhatsApp Business is installed -> opens WhatsApp Business directly without prompting.
 * - If BOTH WhatsApp and WhatsApp Business are installed -> prompts with our White & Pink luxury themed modal.
 */
export async function openWhatsAppDirect(phone?: string | null, message: string = ''): Promise<boolean> {
  const cleanPhone = formatWhatsAppPhone(phone);
  const encodedMsg = encodeURIComponent(message);

  const { hasRegular, hasBusiness } = await detectInstalledWhatsAppApps();

  // Case 1: Device has ONLY WhatsApp Business (not regular)
  if (hasBusiness && !hasRegular) {
    return launchSpecificWhatsApp('business', cleanPhone, encodedMsg);
  }

  // Case 2: Device has ONLY regular WhatsApp (not business)
  if (hasRegular && !hasBusiness) {
    return launchSpecificWhatsApp('regular', cleanPhone, encodedMsg);
  }

  // Case 3: Device has BOTH WhatsApp and WhatsApp Business installed
  if (hasBusiness && hasRegular) {
    const choice = await requestWhatsAppChoice();
    if (choice === 'cancel') {
      return false;
    }
    // Remember if business was selected
    if (choice === 'business') {
      await AsyncStorage.setItem('@shilpi_has_whatsapp_business', 'true').catch(() => {});
    }
    return launchSpecificWhatsApp(choice, cleanPhone, encodedMsg);
  }

  // Default fallback if neither scheme returned true (e.g. testing on web/sim)
  return launchSpecificWhatsApp('regular', cleanPhone, encodedMsg);
}

/**
 * Format currency helper
 */
const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/**
 * Extracts first name
 */
const first = (name: string) => (name || '').trim().split(' ')[0] || name;

/**
 * 1. Booking Confirmation Template
 */
export function getBookingConfirmationMessage(params: {
  clientName: string;
  dateLong: string;
  time: string;
  meridiem: string;
  serviceNames: string;
  venue: string;
  total: number;
  advance: number;
  balance: number;
  notes?: string;
  artistName: string;
  studioName: string;
}): string {
  const {
    clientName,
    dateLong,
    time,
    meridiem,
    serviceNames,
    venue,
    total,
    advance,
    balance,
    notes,
    artistName,
    studioName,
  } = params;

  return `✨ *BOOKING CONFIRMED* ✨

Hi *${first(clientName)}*, your appointment with *${studioName}* is confirmed!

📅 *Date:* ${dateLong}
⏰ *Time:* ${time} ${meridiem}
💄 *Service:* ${serviceNames}
📍 *Venue:* ${venue || 'Studio / Client Residence'}

💰 *Total:* ${fmt(total)}
💵 *Advance Paid:* ${fmt(advance)}
⏳ *Balance Due:* ${fmt(balance)}${notes && notes.trim() ? `\n📝 *Notes:* ${notes.trim()}` : ''}

Looking forward to styling you!
Warm regards,
*${artistName}*
*${studioName}*`;
}

/**
 * 2. Booking Reminder Template
 */
export function getBookingReminderMessage(params: {
  clientName: string;
  dateLong: string;
  time: string;
  meridiem: string;
  serviceNames: string;
  venue: string;
  balance: number;
  artistName: string;
  studioName: string;
}): string {
  const {
    clientName,
    dateLong,
    time,
    meridiem,
    serviceNames,
    venue,
    balance,
    artistName,
    studioName,
  } = params;

  return `✨ *APPOINTMENT REMINDER* ✨

Hi *${first(clientName)}*, this is a gentle reminder for your upcoming appointment with *${studioName}*.

📅 *Date:* ${dateLong}
⏰ *Time:* ${time} ${meridiem}
💄 *Service:* ${serviceNames}
📍 *Venue:* ${venue || 'Studio / Client Residence'}
${balance > 0 ? `⏳ *Balance Due:* ${fmt(balance)}` : '✅ *Payment:* Fully Settled'}

Please arrive with a clean face and any reference looks or outfits you would like us to match.

Looking forward to styling you!
Warm regards,
*${artistName}*
*${studioName}*`;
}

/**
 * 3. Payment Due Reminder Template
 */
export function getPaymentReminderMessage(params: {
  clientName: string;
  dateLong?: string;
  serviceNames?: string;
  dueAmount: number;
  artistName: string;
  studioName: string;
}): string {
  const {
    clientName,
    dateLong,
    serviceNames,
    dueAmount,
    artistName,
    studioName,
  } = params;

  return `🔔 *PAYMENT REMINDER* 🔔

Hi *${first(clientName)}*, hope you are having a wonderful day!

A gentle reminder from *${studioName}* regarding your pending balance.

⏳ *Pending Balance:* ${fmt(dueAmount)}${dateLong ? `\n📅 *Booking Date:* ${dateLong}` : ''}${serviceNames ? `\n💄 *Service:* ${serviceNames}` : ''}

You can conveniently settle the amount via UPI or Cash. Thank you so much for your support!

Warm regards,
*${artistName}*
*${studioName}*`;
}

/**
 * 4. Client Direct Connect Template
 */
export function getClientDirectMessage(params: {
  clientName: string;
  artistName: string;
  studioName: string;
}): string {
  const { clientName, artistName, studioName } = params;

  return `Hi *${first(clientName)}*, hope you are doing well! ✨

This is *${artistName}* from *${studioName}*. Let me know if you have any upcoming events or dates — happy to reserve a priority slot for you!

Warm regards,
*${artistName}*
*${studioName}*`;
}

/**
 * 5. General Task/Custom Reminder Template
 */
export function getGeneralReminderMessage(params: {
  clientName?: string;
  reminderText: string;
  artistName: string;
  studioName: string;
}): string {
  const { clientName, reminderText, artistName, studioName } = params;

  return `🔔 *REMINDER · ${studioName.toUpperCase()}*

Hi *${clientName ? first(clientName) : 'there'}*,

${reminderText}

Warm regards,
*${artistName}*
*${studioName}*`;
}
