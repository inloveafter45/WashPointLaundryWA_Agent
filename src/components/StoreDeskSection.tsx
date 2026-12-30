import { FormEvent, useEffect, useState } from 'react';
import { Copy, MessageCircle, Plus, Search, Send, Trash2 } from 'lucide-react';
import {
  ORDER_STATUS_STEPS,
  type DeskSnapshot,
  type OrderStatus,
  type PickupBooking,
} from '../lib/washpoint';
import {
  buildLeadFollowUpMessage,
  buildOrderStatusMessage,
  buildPickupConfirmationMessage,
  buildQueryFollowUpMessage,
  buildRateCardMessage,
  buildWhatsAppLink,
} from '../lib/whatsappTemplates';

type DeskTab = 'orders' | 'pickups' | 'leads' | 'queries';

const PICKUP_STATUS_OPTIONS: PickupBooking['status'][] = [
  'Scheduled',
  'Driver Assigned',
  'Picked Up',
  'Completed',
];

function formatCreatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface StoreDeskSectionProps {
  snapshot: DeskSnapshot;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenPickupModal: () => void;
  onNotify: (message: string) => void;
}

export function StoreDeskSection({
  snapshot,
  loading,
  onRefresh,
  onOpenPickupModal,
  onNotify,
}: StoreDeskSectionProps) {
  const [activeTab, setActiveTab] = useState<DeskTab>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [whatsAppApiReady, setWhatsAppApiReady] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/whatsapp/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (active && data) {
          setWhatsAppApiReady(Boolean(data.configured));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [newOrder, setNewOrder] = useState({
    customerName: '',
    phone: '',
    itemsSummary: '',
    amountInr: '',
    expectedDelivery: '2026-12-30',
    express: false,
  });

  const [newLead, setNewLead] = useState({
    customerName: '',
    phone: '',
    area: '',
    serviceInterest: '',
  });

  const q = searchQuery.trim().toLowerCase();

  const filteredOrders = snapshot.orders.filter(
    (o) =>
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.phone.toLowerCase().includes(q) ||
      o.itemsSummary.toLowerCase().includes(q),
  );

  const filteredPickups = snapshot.pickups.filter(
    (p) =>
      !q ||
      p.bookingRef.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q),
  );

  const filteredLeads = snapshot.leads.filter(
    (l) =>
      !q ||
      l.customerName.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q) ||
      l.serviceInterest.toLowerCase().includes(q) ||
      (l.area || '').toLowerCase().includes(q),
  );

  const filteredQueries = snapshot.queries.filter(
    (item) =>
      !q ||
      item.customerName.toLowerCase().includes(q) ||
      item.phone.toLowerCase().includes(q) ||
      (item.orderNumber || '').toLowerCase().includes(q) ||
      (item.notes || '').toLowerCase().includes(q),
  );

  const handleOrderStatusChange = async (id: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Order status updated to ${status}.`);
    }
  };

  const handlePickupStatusChange = async (id: string, status: PickupBooking['status']) => {
    const res = await fetch(`/api/pickups/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Pickup marked as ${status}.`);
    }
  };

  const handleDelete = async (path: string, label: string) => {
    const res = await fetch(path, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify(`${label} removed.`);
    }
  };

  const handleSendWhatsAppApi = async (rowId: string, phone: string, message: string, label: string) => {
    setSendingId(rowId);
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: phone, message }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onNotify(data.error || 'Could not send WhatsApp message.');
        return;
      }
      onNotify(`WhatsApp message sent for ${label}.`);
    } catch {
      onNotify('Network error while sending WhatsApp message.');
    } finally {
      setSendingId(null);
    }
  };

  const handleCopyRateCard = async () => {
    try {
      await navigator.clipboard.writeText(buildRateCardMessage());
      onNotify('Rate card and New Year offers copied for WhatsApp.');
    } catch {
      onNotify('Unable to copy automatically. Please copy from the table.');
    }
  };

  const renderWhatsAppActions = (rowId: string, phone: string, message: string, label: string) => (
    <div className="inline-flex items-center gap-1">
      <a
        href={buildWhatsAppLink(phone, message)}
        target="_blank"
        rel="noopener noreferrer"
        title={`Open WhatsApp chat for ${label}`}
        aria-label={`Open WhatsApp for ${label}`}
        className="inline-flex h-8 items-center gap-1 rounded-md border border-border-hairline bg-surface px-2 text-[11px] font-medium text-ink transition-colors hover:border-[#1E7A55] hover:text-[#1E7A55] whitespace-nowrap shrink-0"
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
      {whatsAppApiReady && (
        <button
          type="button"
          disabled={sendingId === rowId}
          onClick={() => handleSendWhatsAppApi(rowId, phone, message, label)}
          title={`Send automated WhatsApp API message for ${label}`}
          aria-label={`Send WhatsApp via API for ${label}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white transition-colors hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const handleAddOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!newOrder.customerName.trim() || !newOrder.phone.trim() || !newOrder.itemsSummary.trim()) {
      return;
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newOrder,
        amountInr: Number(newOrder.amountInr) || 0,
      }),
    });
    if (res.ok) {
      setNewOrder({
        customerName: '',
        phone: '',
        itemsSummary: '',
        amountInr: '',
        expectedDelivery: '2026-12-30',
        express: false,
      });
      setShowOrderForm(false);
      await onRefresh();
      onNotify('New order added to store desk.');
    }
  };

  const handleAddLead = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLead.customerName.trim() || !newLead.phone.trim() || !newLead.serviceInterest.trim()) {
      return;
    }
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newLead,
        sendWhatsAppRateCard: true,
      }),
    });
    if (res.ok) {
      setNewLead({ customerName: '', phone: '', area: '', serviceInterest: '' });
      setShowLeadForm(false);
      await onRefresh();
      onNotify('Lead saved with WhatsApp rate card request.');
    }
  };

  const tabs: Array<{ id: DeskTab; label: string; count: number }> = [
    { id: 'orders', label: 'Orders', count: snapshot.orders.length },
    { id: 'pickups', label: 'Pickups', count: snapshot.pickups.length },
    { id: 'leads', label: 'Leads', count: snapshot.leads.length },
    { id: 'queries', label: 'Queries', count: snapshot.queries.length },
  ];

  return (
    <section
      id="desk"
      className="mx-auto max-w-[1200px] border-t border-border-hairline px-6 py-16 md:px-10 md:py-20"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-muted">
            Live Operations · Synced with Priya’s calls
          </p>
          <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-ink md:text-4xl">
            Store desk
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, ID..."
              aria-label="Search store desk records"
              className="h-9 w-56 rounded-lg border border-border-hairline bg-surface pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-none"
            />
          </div>

          {activeTab === 'orders' && (
            <button
              type="button"
              onClick={() => setShowOrderForm((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Order</span>
            </button>
          )}
          {activeTab === 'pickups' && (
            <button
              type="button"
              onClick={onOpenPickupModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Schedule Pickup</span>
            </button>
          )}
          {activeTab === 'leads' && (
            <>
              <button
                type="button"
                onClick={handleCopyRateCard}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Rate Card</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLeadForm((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Lead</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Store desk views"
        className="mt-6 inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(20,33,38,0.06)]'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Add Order Form */}
      {showOrderForm && activeTab === 'orders' && (
        <form
          onSubmit={handleAddOrder}
          className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border-hairline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            type="text"
            required
            placeholder="Customer name"
            value={newOrder.customerName}
            onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
          />
          <input
            type="tel"
            required
            placeholder="Phone number"
            value={newOrder.phone}
            onChange={(e) => setNewOrder({ ...newOrder, phone: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink tabular-nums focus-visible:border-brand focus-visible:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Items (e.g., 4 kg Wash & Fold)"
            value={newOrder.itemsSummary}
            onChange={(e) => setNewOrder({ ...newOrder, itemsSummary: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink focus-visible:border-brand focus-visible:outline-none lg:col-span-2"
          />
          <input
            type="number"
            min="0"
            placeholder="Amount (₹)"
            value={newOrder.amountInr}
            onChange={(e) => setNewOrder({ ...newOrder, amountInr: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink tabular-nums focus-visible:border-brand focus-visible:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 flex-1 rounded-lg bg-brand px-3 text-xs font-medium text-white hover:bg-brand-hover cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowOrderForm(false)}
              className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink-secondary hover:bg-surface-muted cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Inline Add Lead Form */}
      {showLeadForm && activeTab === 'leads' && (
        <form
          onSubmit={handleAddLead}
          className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border-hairline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <input
            type="text"
            required
            placeholder="Customer name"
            value={newLead.customerName}
            onChange={(e) => setNewLead({ ...newLead, customerName: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
          />
          <input
            type="tel"
            required
            placeholder="WhatsApp / phone"
            value={newLead.phone}
            onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink tabular-nums focus-visible:border-brand focus-visible:outline-none"
          />
          <input
            type="text"
            placeholder="Area (e.g., Kavesar)"
            value={newLead.area}
            onChange={(e) => setNewLead({ ...newLead, area: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Service interest"
            value={newLead.serviceInterest}
            onChange={(e) => setNewLead({ ...newLead, serviceInterest: e.target.value })}
            className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 flex-1 rounded-lg bg-brand px-3 text-xs font-medium text-white hover:bg-brand-hover cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowLeadForm(false)}
              className="h-9 rounded-lg border border-border-hairline px-3 text-xs text-ink-secondary hover:bg-surface-muted cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Table Container */}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-border-hairline bg-surface">
        {loading ? (
          <div className="space-y-3 p-6">
            <div className="h-9 animate-pulse rounded bg-surface-muted" />
            <div className="h-9 animate-pulse rounded bg-surface-muted" />
            <div className="h-9 animate-pulse rounded bg-surface-muted" />
          </div>
        ) : activeTab === 'orders' ? (
          filteredOrders.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-ink-secondary">
              No matching orders found.
            </div>
          ) : (
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Expected</th>
                  <th className="px-4 py-3 text-right font-medium">Bill</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline text-xs">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 font-mono font-medium text-ink whitespace-nowrap">
                      {order.orderNumber}
                      {order.express && (
                        <span className="ml-1.5 font-sans font-normal text-accent-warm">
                          · Express
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-ink">{order.customerName}</div>
                      <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {order.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{order.itemsSummary}</td>
                    <td className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums whitespace-nowrap">
                      {order.expectedDelivery}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-ink tabular-nums whitespace-nowrap">
                      ₹{order.amountInr}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        value={order.status}
                        aria-label={`Status for order ${order.orderNumber}`}
                        onChange={(e) =>
                          handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="h-8 rounded-md border border-border-hairline bg-surface px-2 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
                      >
                        {ORDER_STATUS_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {renderWhatsAppActions(
                          order.id,
                          order.phone,
                          buildOrderStatusMessage(order),
                          order.orderNumber,
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(`/api/orders/${order.id}`, `Order ${order.orderNumber}`)}
                          aria-label={`Remove order ${order.orderNumber}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : activeTab === 'pickups' ? (
          filteredPickups.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-ink-secondary">
                No scheduled pickups yet. Ask Priya to book a pickup or schedule one directly.
              </p>
              <button
                type="button"
                onClick={onOpenPickupModal}
                className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-xs font-medium text-white hover:bg-brand-hover cursor-pointer"
              >
                Schedule First Pickup
              </button>
            </div>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                  <th className="px-5 py-3 font-medium">Ref &amp; Source</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Slot</th>
                  <th className="px-4 py-3 font-medium">Items &amp; Offer</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline text-xs">
                {filteredPickups.map((pk) => (
                  <tr key={pk.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-medium text-ink">{pk.bookingRef}</div>
                      <div className="text-[11px] text-ink-muted">
                        {pk.source === 'voice_call' ? 'Voice call' : 'Web form'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-ink">{pk.customerName}</div>
                      <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {pk.phone}
                      </div>
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5 text-ink-secondary">{pk.address}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-ink tabular-nums">{pk.pickupDate}</div>
                      <div className="text-[11px] text-ink-muted">{pk.pickupTimeSlot}</div>
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5">
                      <div className="text-ink-secondary">{pk.servicesSummary}</div>
                      {pk.offerApplied && (
                        <div className="mt-0.5 text-[11px] text-accent-warm">
                          {pk.offerApplied}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        value={pk.status}
                        aria-label={`Status for pickup ${pk.bookingRef}`}
                        onChange={(e) =>
                          handlePickupStatusChange(pk.id, e.target.value as PickupBooking['status'])
                        }
                        className="h-8 rounded-md border border-border-hairline bg-surface px-2 text-xs text-ink focus-visible:border-brand focus-visible:outline-none"
                      >
                        {PICKUP_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {renderWhatsAppActions(
                          pk.id,
                          pk.phone,
                          buildPickupConfirmationMessage(pk),
                          pk.bookingRef,
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(`/api/pickups/${pk.id}`, `Pickup ${pk.bookingRef}`)}
                          aria-label={`Remove pickup ${pk.bookingRef}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : activeTab === 'leads' ? (
          filteredLeads.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-ink-secondary">
                No leads saved yet. When callers ask Priya for the rate card on WhatsApp or call from outside Waghbil, they appear here automatically.
              </p>
              <button
                type="button"
                onClick={() => setShowLeadForm(true)}
                className="mt-4 inline-flex h-9 items-center rounded-lg border border-border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
              >
                Add Lead Manually
              </button>
            </div>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                  <th className="px-5 py-3 font-medium">Lead</th>
                  <th className="px-4 py-3 font-medium">Area</th>
                  <th className="px-4 py-3 font-medium">Service Interest</th>
                  <th className="px-4 py-3 font-medium">Follow-up</th>
                  <th className="px-4 py-3 font-medium">Saved</th>
                  <th className="px-4 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline text-xs">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-ink">{lead.customerName}</div>
                      <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {lead.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{lead.area || '—'}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">{lead.serviceInterest}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      {lead.sendWhatsAppRateCard ? 'Send WhatsApp rate card' : 'Callback'}
                      <span className="text-ink-muted">
                        {' · '}
                        {lead.source === 'voice_call' ? 'Voice call' : 'Web form'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-ink-muted tabular-nums whitespace-nowrap">
                      {formatCreatedAt(lead.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {renderWhatsAppActions(
                          lead.id,
                          lead.phone,
                          buildLeadFollowUpMessage(lead),
                          lead.customerName,
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(`/api/leads/${lead.id}`, 'Lead')}
                          aria-label={`Remove lead ${lead.customerName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : filteredQueries.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-ink-secondary">
            No order status queries or escalations logged yet. Any missing order lookup or manager callback logged by Priya appears here.
          </div>
        ) : (
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Order Ref</th>
                <th className="px-4 py-3 font-medium">Issue Type</th>
                <th className="px-4 py-3 font-medium">Notes</th>
                <th className="px-4 py-3 font-medium">Logged</th>
                <th className="px-4 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline text-xs">
              {filteredQueries.map((entry) => (
                <tr key={entry.id} className="hover:bg-canvas/60">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-ink">{entry.customerName}</div>
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {entry.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-ink-secondary">
                    {entry.orderNumber || '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-ink">{entry.issueType.replace(/_/g, ' ')}</span>
                    {entry.escalatedToManager && (
                      <span className="ml-1.5 font-medium text-[#9E2A2B]">
                        · Manager callback
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-ink-secondary">{entry.notes || '—'}</td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-ink-muted tabular-nums whitespace-nowrap">
                    {formatCreatedAt(entry.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {renderWhatsAppActions(
                        entry.id,
                        entry.phone,
                        buildQueryFollowUpMessage(entry),
                        entry.customerName,
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(`/api/queries/${entry.id}`, 'Query log')}
                        aria-label={`Remove query from ${entry.customerName}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
