import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Type,
  type FunctionDeclaration,
} from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  createLead,
  createOrder,
  createOrderQuery,
  createPickup,
  deleteLead,
  deleteOrder,
  deleteOrderQuery,
  deletePickup,
  getDeskSnapshot,
  lookupOrders,
  updateOrderStatus,
  updatePickupStatus,
} from './server/store.ts';
import { PRIYA_SYSTEM_INSTRUCTION } from './server/priyaPrompt.ts';
import {
  getWhatsAppConfigStatus,
  notifyShopOwnerOnWhatsApp,
  sendWhatsAppText,
} from './server/whatsapp.ts';
import {
  buildOrderStatusMessage,
  buildPickupConfirmationMessage,
  buildRateCardMessage,
} from './src/lib/whatsappTemplates.ts';
import type { OrderStatus, PickupBooking } from './src/lib/washpoint.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Dedicated module-scope Live API client using v1beta as required by gemini-4-live.
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Aoede', 'Leda', 'Puck', 'Charon', 'Fenrir']);
const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'Received',
  'In Washing',
  'Ironing',
  'Ready for Delivery',
  'Out for Delivery',
]);
const VALID_PICKUP_STATUSES = new Set<PickupBooking['status']>([
  'Scheduled',
  'Driver Assigned',
  'Picked Up',
  'Completed',
]);

const PRIYA_TOOLS: FunctionDeclaration[] = [
  {
    name: 'book_pickup',
    description:
      'Schedules a doorstep laundry pickup for Wash Point Laundry after confirming customer name, address, date, time slot, services/items, and phone number.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: 'Full name of the customer.',
        },
        phone: {
          type: Type.STRING,
          description: 'Customer contact phone number.',
        },
        address: {
          type: Type.STRING,
          description: 'Full pickup address with flat/building name and landmark in Thane West.',
        },
        pickupDate: {
          type: Type.STRING,
          description: 'Preferred pickup date (e.g., Today, Tomorrow, or YYYY-MM-DD).',
        },
        pickupTimeSlot: {
          type: Type.STRING,
          description: 'Pickup/delivery time slot (always 9:00 AM – 9:30 AM, every day except Mondays).',
        },
        servicesSummary: {
          type: Type.STRING,
          description: 'Approximate services or items (e.g., 5 kg wash & fold, 2 pairs of shoes).',
        },
        offerApplied: {
          type: Type.STRING,
          description:
            'New Year monthly offer applied if relevant (e.g., Offer #3 Steam Ironing 50 clothes ₹1,299/month or Offer #9 Laundry by KG Wash & Fold 15 Kg ₹1,485/month).',
        },
      },
      required: ['customerName', 'phone', 'address', 'pickupDate', 'pickupTimeSlot', 'servicesSummary'],
    },
  },
  {
    name: 'check_order_status',
    description:
      'Searches the Wash Point Laundry order system by order/bill number, customer phone number, or customer name to retrieve real-time order status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        orderNumber: {
          type: Type.STRING,
          description: 'Bill or order number like WP-1042.',
        },
        phone: {
          type: Type.STRING,
          description: 'Customer phone number.',
        },
        customerName: {
          type: Type.STRING,
          description: 'Customer full or partial name.',
        },
      },
    },
  },
  {
    name: 'log_order_status_query',
    description:
      'Logs an order status callback request or escalated complaint (delayed order, missing item, damaged item, or order not found) for the store manager.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: 'Customer name.',
        },
        phone: {
          type: Type.STRING,
          description: 'Customer phone number for WhatsApp/call follow-up.',
        },
        orderNumber: {
          type: Type.STRING,
          description: 'Order or bill number if provided.',
        },
        issueType: {
          type: Type.STRING,
          enum: ['status_check', 'delayed_order', 'missing_item', 'damaged_item', 'other'],
          description: 'Category of the query or issue.',
        },
        notes: {
          type: Type.STRING,
          description: 'Brief summary of what the customer reported.',
        },
        escalatedToManager: {
          type: Type.BOOLEAN,
          description: 'True if the customer is upset, order is delayed/missing/damaged, or requires owner/manager callback.',
        },
      },
      required: ['customerName', 'phone', 'issueType', 'escalatedToManager'],
    },
  },
  {
    name: 'save_lead',
    description:
      'Saves a new enquiry or lead when a caller wants the rate card/New Year offer on WhatsApp, wants to think about it, or is outside the current service area.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: 'Customer name.',
        },
        phone: {
          type: Type.STRING,
          description: 'Customer phone/WhatsApp number.',
        },
        area: {
          type: Type.STRING,
          description: 'Locality or neighborhood in/near Thane.',
        },
        serviceInterest: {
          type: Type.STRING,
          description:
            'Service or New Year monthly offer they asked about (e.g., Offer #5 Wash & Dry Ironing 50 clothes, Curtain Cleaning, Wash & Fold).',
        },
        notes: {
          type: Type.STRING,
          description: 'Helpful context for follow-up.',
        },
        sendWhatsAppRateCard: {
          type: Type.BOOLEAN,
          description: 'Whether to send the rate card and New Year offer on WhatsApp.',
        },
      },
      required: ['customerName', 'phone', 'serviceInterest'],
    },
  },
];

const app = express();
app.use(express.json({ limit: '1mb' }));

const server = http.createServer(app);
const liveWss = new WebSocketServer({ server, path: '/api/live' });
const activeClients = new Set<WebSocket>();

function broadcastDeskUpdate(): void {
  const payload = JSON.stringify({
    type: 'desk_update',
    snapshot: getDeskSnapshot(),
  });
  for (const client of activeClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// REST API endpoints
app.get('/api/desk', (_req, res) => {
  res.json(getDeskSnapshot());
});

app.get('/api/orders/lookup', (req, res) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber : '';
  const phone = typeof req.query.phone === 'string' ? req.query.phone : '';
  const customerName = typeof req.query.customerName === 'string' ? req.query.customerName : '';
  res.json({ orders: lookupOrders({ orderNumber, phone, customerName }) });
});

app.post('/api/orders', (req, res) => {
  const { customerName, phone, itemsSummary, amountInr, expectedDelivery, express, notes } =
    req.body ?? {};
  if (!customerName || !phone || !itemsSummary) {
    res.status(400).json({ error: 'Name, phone number, and items are required.' });
    return;
  }
  const order = createOrder({
    customerName: String(customerName),
    phone: String(phone),
    itemsSummary: String(itemsSummary),
    amountInr: Number(amountInr) || 0,
    expectedDelivery: String(expectedDelivery || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)),
    express: Boolean(express),
    notes: notes ? String(notes) : undefined,
  });
  broadcastDeskUpdate();
  res.status(201).json(order);
});

app.patch('/api/orders/:id', (req, res) => {
  const status = req.body?.status as OrderStatus;
  if (!VALID_ORDER_STATUSES.has(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const updated = updateOrderStatus(req.params.id, status);
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json(updated);
});

app.delete('/api/orders/:id', (req, res) => {
  const removed = deleteOrder(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json({ ok: true });
});

app.post('/api/pickups', (req, res) => {
  const {
    customerName,
    phone,
    address,
    pickupDate,
    pickupTimeSlot,
    servicesSummary,
    offerApplied,
  } = req.body ?? {};
  if (!customerName || !phone || !address || !pickupDate || !pickupTimeSlot || !servicesSummary) {
    res.status(400).json({ error: 'All pickup booking fields are required.' });
    return;
  }
  const booking = createPickup({
    customerName: String(customerName),
    phone: String(phone),
    address: String(address),
    pickupDate: String(pickupDate),
    pickupTimeSlot: String(pickupTimeSlot),
    servicesSummary: String(servicesSummary),
    offerApplied: offerApplied ? String(offerApplied) : undefined,
    source: 'web_form',
  });
  broadcastDeskUpdate();
  res.status(201).json(booking);
});

app.patch('/api/pickups/:id', (req, res) => {
  const status = req.body?.status as PickupBooking['status'];
  if (!VALID_PICKUP_STATUSES.has(status)) {
    res.status(400).json({ error: 'Invalid pickup status.' });
    return;
  }
  const updated = updatePickupStatus(req.params.id, status);
  if (!updated) {
    res.status(404).json({ error: 'Pickup booking not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json(updated);
});

app.delete('/api/pickups/:id', (req, res) => {
  const removed = deletePickup(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Pickup booking not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json({ ok: true });
});

app.post('/api/leads', (req, res) => {
  const { customerName, phone, area, serviceInterest, notes, sendWhatsAppRateCard } =
    req.body ?? {};
  if (!customerName || !phone || !serviceInterest) {
    res.status(400).json({ error: 'Name, phone number, and service of interest are required.' });
    return;
  }
  const lead = createLead({
    customerName: String(customerName),
    phone: String(phone),
    area: area ? String(area) : undefined,
    serviceInterest: String(serviceInterest),
    notes: notes ? String(notes) : undefined,
    sendWhatsAppRateCard: Boolean(sendWhatsAppRateCard ?? true),
    source: 'web_form',
  });
  broadcastDeskUpdate();
  res.status(201).json(lead);
});

app.delete('/api/leads/:id', (req, res) => {
  const removed = deleteLead(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json({ ok: true });
});

app.post('/api/queries', (req, res) => {
  const { customerName, phone, orderNumber, issueType, notes, escalatedToManager } =
    req.body ?? {};
  if (!customerName || !phone) {
    res.status(400).json({ error: 'Name and phone number are required.' });
    return;
  }
  const query = createOrderQuery({
    customerName: String(customerName),
    phone: String(phone),
    orderNumber: orderNumber ? String(orderNumber) : undefined,
    issueType: issueType || 'status_check',
    notes: notes ? String(notes) : undefined,
    escalatedToManager: Boolean(escalatedToManager),
  });
  broadcastDeskUpdate();
  res.status(201).json(query);
});

app.delete('/api/queries/:id', (req, res) => {
  const removed = deleteOrderQuery(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Query log not found.' });
    return;
  }
  broadcastDeskUpdate();
  res.json({ ok: true });
});

// WhatsApp Business Cloud API routes
app.get('/api/whatsapp/status', (_req, res) => {
  res.json({
    ...getWhatsAppConfigStatus(),
    webhookPath: '/api/webhooks/whatsapp',
  });
});

app.post('/api/whatsapp/send', async (req, res) => {
  const { to, message } = req.body ?? {};
  if (!to || !message) {
    res.status(400).json({ error: 'Recipient phone number and message text are required.' });
    return;
  }
  const result = await sendWhatsAppText(String(to), String(message));
  if (!result.sent) {
    res.status(result.notConfigured ? 503 : 502).json({
      error: result.error || 'Failed to send WhatsApp message.',
      notConfigured: Boolean(result.notConfigured),
    });
    return;
  }
  res.json({ ok: true, messageId: result.messageId });
});

// Meta WhatsApp Webhook verification
app.get('/api/webhooks/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();

  if (mode === 'subscribe' && expectedToken && token === expectedToken) {
    res.status(200).send(String(challenge || ''));
    return;
  }
  res.sendStatus(403);
});

// Meta WhatsApp incoming message webhook
app.post('/api/webhooks/whatsapp', async (req, res) => {
  try {
    const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value;
        const messages = Array.isArray(value?.messages) ? value.messages : [];
        const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
        const contactName = String(contacts[0]?.profile?.name || 'WhatsApp Caller');

        for (const msg of messages) {
          if (msg?.type !== 'text' || !msg?.text?.body) continue;
          const fromPhone = String(msg.from || '').slice(-10);
          const bodyText = String(msg.text.body).trim();
          const orderMatch = bodyText.match(/WP-\d{3,6}/i);

          if (orderMatch) {
            const matched = lookupOrders({ orderNumber: orderMatch[0] });
            if (matched.length > 0 && getWhatsAppConfigStatus().configured) {
              await sendWhatsAppText(msg.from, buildOrderStatusMessage(matched[0]));
              continue;
            }
          }

          createLead({
            customerName: contactName,
            phone: fromPhone || String(msg.from || ''),
            serviceInterest: bodyText.slice(0, 180),
            notes: 'Incoming message from WhatsApp webhook',
            sendWhatsAppRateCard: /rate|price|offer|plan|menu/i.test(bodyText),
            source: 'web_form',
          });
          broadcastDeskUpdate();

          if (/rate|price|offer|plan|menu/i.test(bodyText) && getWhatsAppConfigStatus().configured) {
            await sendWhatsAppText(msg.from, buildRateCardMessage(contactName));
          }
        }
      }
    }
    res.sendStatus(200);
  } catch {
    res.sendStatus(200);
  }
});

function executePriyaTool(
  name: string,
  args: Record<string, unknown>,
): { result: Record<string, unknown>; summary: string; kind: string } {
  if (name === 'book_pickup') {
    const booking = createPickup({
      customerName: String(args.customerName || 'Caller'),
      phone: String(args.phone || ''),
      address: String(args.address || ''),
      pickupDate: String(args.pickupDate || 'Next available slot'),
      pickupTimeSlot: String(args.pickupTimeSlot || '9:00 AM – 9:30 AM'),
      servicesSummary: String(args.servicesSummary || 'Laundry pickup'),
      offerApplied: args.offerApplied ? String(args.offerApplied) : undefined,
      source: 'voice_call',
    });
    broadcastDeskUpdate();
    if (getWhatsAppConfigStatus().configured) {
      void sendWhatsAppText(booking.phone, buildPickupConfirmationMessage(booking));
      void notifyShopOwnerOnWhatsApp(
        `New pickup booked via Priya (${booking.bookingRef}): ${booking.customerName}, ${booking.phone}, ${booking.pickupDate} (${booking.pickupTimeSlot}), ${booking.address}. Items: ${booking.servicesSummary}`,
      );
    }
    return {
      kind: 'book_pickup',
      summary: `Booked pickup ${booking.bookingRef} for ${booking.customerName} (${booking.pickupDate}, ${booking.pickupTimeSlot})`,
      result: {
        success: true,
        bookingRef: booking.bookingRef,
        whatsAppAutoSent: getWhatsAppConfigStatus().configured,
        message: 'Pickup scheduled. Remind the customer that our pickup boy will call 15 minutes before arriving.',
      },
    };
  }

  if (name === 'check_order_status') {
    const matches = lookupOrders({
      orderNumber: typeof args.orderNumber === 'string' ? args.orderNumber : undefined,
      phone: typeof args.phone === 'string' ? args.phone : undefined,
      customerName: typeof args.customerName === 'string' ? args.customerName : undefined,
    });
    if (matches.length > 0) {
      const top = matches[0];
      return {
        kind: 'check_order_status',
        summary: `Found ${top.orderNumber} (${top.customerName}) — ${top.status}`,
        result: {
          found: true,
          matches: matches.map((m) => ({
            orderNumber: m.orderNumber,
            customerName: m.customerName,
            itemsSummary: m.itemsSummary,
            status: m.status,
            amountInr: m.amountInr,
            expectedDelivery: m.expectedDelivery,
            express: m.express,
          })),
        },
      };
    }
    return {
      kind: 'check_order_status',
      summary: 'No matching order found in system',
      result: {
        found: false,
        message:
          'No order found matching those details. Politely tell the customer you will pass their details to the store manager and call or WhatsApp within 15 minutes, then call log_order_status_query.',
      },
    };
  }

  if (name === 'log_order_status_query') {
    const allowedIssueTypes = new Set([
      'status_check',
      'delayed_order',
      'missing_item',
      'damaged_item',
      'other',
    ]);
    const rawType = typeof args.issueType === 'string' ? args.issueType : 'status_check';
    const issueType = allowedIssueTypes.has(rawType)
      ? (rawType as 'status_check' | 'delayed_order' | 'missing_item' | 'damaged_item' | 'other')
      : 'status_check';
    const entry = createOrderQuery({
      customerName: String(args.customerName || 'Caller'),
      phone: String(args.phone || ''),
      orderNumber: args.orderNumber ? String(args.orderNumber) : undefined,
      issueType,
      notes: args.notes ? String(args.notes) : undefined,
      escalatedToManager: Boolean(args.escalatedToManager),
    });
    broadcastDeskUpdate();
    if (entry.escalatedToManager && getWhatsAppConfigStatus().shopNotifyEnabled) {
      void notifyShopOwnerOnWhatsApp(
        `Escalated query for ${entry.customerName} (${entry.phone})${entry.orderNumber ? ` — Order ${entry.orderNumber}` : ''}: ${entry.issueType}. ${entry.notes || ''}`,
      );
    }
    return {
      kind: 'log_order_status_query',
      summary: `${entry.escalatedToManager ? 'Escalated to manager' : 'Logged status query'} for ${entry.customerName}`,
      result: {
        success: true,
        queryId: entry.id,
        escalatedToManager: entry.escalatedToManager,
        message: 'Details logged for the store manager to follow up within 15 minutes.',
      },
    };
  }

  if (name === 'save_lead') {
    const lead = createLead({
      customerName: String(args.customerName || 'Caller'),
      phone: String(args.phone || ''),
      area: args.area ? String(args.area) : undefined,
      serviceInterest: String(args.serviceInterest || 'General Laundry Enquiry'),
      notes: args.notes ? String(args.notes) : undefined,
      sendWhatsAppRateCard: args.sendWhatsAppRateCard !== false,
      source: 'voice_call',
    });
    broadcastDeskUpdate();
    if (lead.sendWhatsAppRateCard && getWhatsAppConfigStatus().configured) {
      void sendWhatsAppText(lead.phone, buildRateCardMessage(lead.customerName));
    }
    return {
      kind: 'save_lead',
      summary: `Saved lead for ${lead.customerName} (${lead.serviceInterest})`,
      result: {
        success: true,
        leadId: lead.id,
        whatsAppAutoSent: lead.sendWhatsAppRateCard && getWhatsAppConfigStatus().configured,
        message: 'Lead saved to the store desk. Confirm we will send the rate card and New Year offer on WhatsApp.',
      },
    };
  }

  return {
    kind: name,
    summary: `Unknown tool: ${name}`,
    result: { error: `Unknown tool ${name}` },
  };
}

liveWss.on('connection', async (clientWs, req) => {
  activeClients.add(clientWs);

  const requestUrl = new URL(req.url || '/api/live', `http://${req.headers.host || 'localhost'}`);
  const requestedVoice = requestUrl.searchParams.get('voice') || 'Kore';
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

  let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;

  const safeSend = (payload: Record<string, unknown>) => {
    if (!closed && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  if (!process.env.GEMINI_API_KEY) {
    safeSend({
      type: 'error',
      message: 'GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets.',
    });
    clientWs.close();
    activeClients.delete(clientWs);
    return;
  }

  try {
    session = await liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: PRIYA_TOOLS }],
        systemInstruction: PRIYA_SYSTEM_INSTRUCTION,
      },
      callbacks: {
        onopen: () => {
          safeSend({ type: 'ready', voiceName });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;

          if (content?.inputTranscription?.text) {
            safeSend({
              type: 'input_transcript',
              text: content.inputTranscription.text,
            });
          }

          if (content?.outputTranscription?.text) {
            safeSend({
              type: 'output_transcript',
              text: content.outputTranscription.text,
            });
          }

          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              safeSend({
                type: 'audio',
                audio: part.inlineData.data,
              });
            }
          }

          if (content?.interrupted) {
            safeSend({ type: 'interrupted' });
          }

          if (content?.turnComplete) {
            safeSend({ type: 'turn_complete' });
          }

          const calls = message.toolCall?.functionCalls ?? [];
          if (calls.length > 0 && session) {
            const responses = calls.map((call) => {
              const args = (call.args ?? {}) as Record<string, unknown>;
              const outcome = executePriyaTool(call.name || '', args);
              safeSend({
                type: 'tool_event',
                tool: outcome.kind,
                summary: outcome.summary,
                args,
              });
              return {
                id: call.id,
                name: call.name,
                response: outcome.result,
              };
            });

            session.sendToolResponse({
              functionResponses: responses,
            });
          }
        },
        onerror: (err: unknown) => {
          const detail = err instanceof Error ? err.message : 'Live voice connection error.';
          safeSend({ type: 'error', message: detail });
        },
        onclose: () => {
          if (!closed) {
            closed = true;
            safeSend({ type: 'closed' });
            clientWs.close();
          }
        },
      },
    });

    // Greet the caller naturally once connected.
    session.sendRealtimeInput({
      text: 'The customer has just connected on the phone. Greet them warmly as Priya from Wash Point Laundry and ask how you can help.',
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unable to connect to the live voice service.';
    safeSend({ type: 'error', message });
    clientWs.close();
    activeClients.delete(clientWs);
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session || closed) return;
    try {
      const data = JSON.parse(raw.toString()) as {
        type?: string;
        audio?: string;
        text?: string;
      };
      if (data.audio) {
        session.sendRealtimeInput({
          audio: {
            data: data.audio,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } else if (data.text && typeof data.text === 'string') {
        const cleanText = data.text.trim().slice(0, 600);
        if (cleanText) {
          session.sendRealtimeInput({ text: cleanText });
        }
      }
    } catch {
      // Ignore malformed frames
    }
  });

  clientWs.on('close', () => {
    closed = true;
    activeClients.delete(clientWs);
    try {
      session?.close();
    } catch {
      // Already closed
    }
  });
});

async function start(): Promise<void> {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Wash Point Laundry server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
