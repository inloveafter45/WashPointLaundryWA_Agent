const GRAPH_API_VERSION = 'v21.0';

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function getWhatsAppConfigStatus(): {
  configured: boolean;
  shopNotifyEnabled: boolean;
} {
  const token = Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  const phoneId = Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
  const shopNumber = Boolean(process.env.WHATSAPP_SHOP_NUMBER?.trim());
  return {
    configured: token && phoneId,
    shopNotifyEnabled: token && phoneId && shopNumber,
  };
}

export async function sendWhatsAppText(
  to: string,
  body: string,
): Promise<{ sent: boolean; messageId?: string; error?: string; notConfigured?: boolean }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!accessToken || !phoneNumberId) {
    return {
      sent: false,
      notConfigured: true,
      error:
        'WhatsApp Business API is not configured yet. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings > Secrets, or use the direct WhatsApp link button.',
    };
  }

  const recipient = normalizeWhatsAppNumber(to);
  if (!recipient || recipient.length < 10) {
    return { sent: false, error: 'Please provide a valid phone number.' };
  }

  const text = body.trim().slice(0, 4096);
  if (!text) {
    return { sent: false, error: 'Message text cannot be empty.' };
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: text,
        },
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!response.ok) {
      return {
        sent: false,
        error: data.error?.message || `WhatsApp API error (${response.status})`,
      };
    }

    return {
      sent: true,
      messageId: data.messages?.[0]?.id,
    };
  } catch (err: unknown) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Unable to reach WhatsApp Cloud API.',
    };
  }
}

export async function notifyShopOwnerOnWhatsApp(message: string): Promise<void> {
  const shopNumber = process.env.WHATSAPP_SHOP_NUMBER?.trim();
  if (!shopNumber || !getWhatsAppConfigStatus().configured) return;
  await sendWhatsAppText(shopNumber, message);
}
