/**
 * The publication snapshot is the contract between the private record and the public page.
 *
 * A published page renders from this object and never from live rows. That is what makes
 * "unpublish" meaningful: there is a stored, dated artefact of exactly what was public, and
 * editing a draft afterwards cannot change a page that a buyer already has open.
 *
 * Everything in here has already been filtered for visibility. The builder is pure, so the
 * filtering rules are unit-tested without a database.
 */

export const SNAPSHOT_VERSION = 1;

export const PUBLIC_DISCLAIMER =
  'Details supplied by the seller’s representative and not independently verified. ' +
  'Measurements, zoning and availability should be confirmed during due diligence.';

export type SnapshotFact = {
  key: string;
  value: string;
  /** Where the value came from: manual entry, a document, or an extraction run. */
  sourceType: string;
};

export type SnapshotMedia = {
  key: string;
  kind: string;
  isCover: boolean;
  width: number | null;
  height: number | null;
};

export type SnapshotPrice =
  | { visibility: 'public'; amount: string; currency: string }
  | { visibility: 'on_request'; amount: null; currency: null }
  | { visibility: 'hidden'; amount: null; currency: null };

export type PublicationSnapshot = {
  v: typeof SNAPSHOT_VERSION;
  propertyId: string;
  workspaceId: string;
  slug: string;
  title: string;
  description: string | null;
  propertyType: string;
  availability: string;
  place: {
    city: string | null;
    region: string | null;
    country: string | null;
    postalCode: string | null;
    precision: 'exact' | 'approximate' | 'unknown';
    /** PRD D07: per-property disclosure. Default area. Never inferred from precision. */
    disclosure: 'exact' | 'street' | 'area';
    /** exact: the full line. street: house number removed. area: always null. */
    addressLine: string | null;
  };
  price: SnapshotPrice;
  facts: SnapshotFact[];
  media: SnapshotMedia[];
  contactEmail: string | null;
  rightsAttestedAt: string | null;
  publishedAt: string;
  /** D09: every export is stamped with the record version it was rendered from. */
  recordVersion: number;
  disclaimer: string;
};

type DetailRow = {
  key: string;
  value: string | null;
  sourceType: string;
  approvalState: string;
  isPublic: boolean;
};

type MediaRow = {
  storageKey: string;
  kind: string;
  isCover: boolean;
  visibility: string;
  sortOrder: number;
  width: number | null;
  height: number | null;
};

export type SnapshotInput = {
  property: {
    id: string;
    workspaceId: string;
    slug: string;
    title: string;
    description: string | null;
    propertyType: string;
    availabilityStatus: string;
    addressLine: string | null;
    postalCode: string | null;
    locationDisclosure: 'exact' | 'street' | 'area';
    city: string | null;
    region: string | null;
    country: string | null;
    locationPrecision: 'exact' | 'approximate' | 'unknown';
    priceAmount: string | null;
    currency: string | null;
    priceVisibility: 'public' | 'on_request' | 'hidden';
    rightsAttestedAt: Date | null;
  };
  details: DetailRow[];
  media: MediaRow[];
  contactEmail: string | null;
  publishedAt: Date;
  recordVersion: number;
};

/** A value only reaches a buyer when it was approved, marked public, and is actually there. */
export function isPublishableFact(row: DetailRow): boolean {
  return row.approvalState === 'approved' && row.isPublic === true && Boolean(row.value?.trim());
}

export function resolvePrice(property: SnapshotInput['property']): SnapshotPrice {
  if (property.priceVisibility === 'hidden') {
    return { visibility: 'hidden', amount: null, currency: null };
  }
  // "Price on request" is a decision, not a fallback for a missing number.
  if (property.priceVisibility === 'on_request') {
    return { visibility: 'on_request', amount: null, currency: null };
  }
  if (!property.priceAmount || !property.currency) {
    // A public price with no amount cannot be published as a price. Say "on request" rather
    // than rendering an empty figure that reads like zero.
    return { visibility: 'on_request', amount: null, currency: null };
  }
  return { visibility: 'public', amount: property.priceAmount, currency: property.currency };
}

export function buildSnapshot(input: SnapshotInput): PublicationSnapshot {
  const property = input.property;

  const facts = input.details
    .filter(isPublishableFact)
    .map((row) => ({ key: row.key, value: row.value!.trim(), sourceType: row.sourceType }));

  const media = input.media
    .filter((row) => row.visibility === 'public')
    .sort((a, b) => Number(b.isCover) - Number(a.isCover) || a.sortOrder - b.sortOrder)
    .map((row) => ({
      key: row.storageKey,
      kind: row.kind,
      isCover: row.isCover,
      width: row.width,
      height: row.height,
    }));

  const disclosure = property.locationDisclosure ?? 'area';
  const rawLine = property.addressLine?.trim() || null;
  const citySeg = [property.city, property.region, property.postalCode].filter(Boolean).join(', ');

  // D07: what the public may see is decided per property, here, once. The page, the map, the
  // deal sheet and the summary all render from this string — never from raw rows.
  let publicAddress: string | null = null;
  if (disclosure === 'exact') {
    publicAddress = rawLine ? [rawLine, citySeg].filter(Boolean).join(', ') : null;
  } else if (disclosure === 'street') {
    const street = rawLine?.replace(/^\s*\d+[A-Za-z]?[\-\/]?\d*\s+/, '').trim() || null;
    publicAddress = street ? [street, citySeg].filter(Boolean).join(', ') : null;
  }

  return {
    v: SNAPSHOT_VERSION,
    propertyId: property.id,
    workspaceId: property.workspaceId,
    slug: property.slug,
    title: property.title,
    description: property.description?.trim() || null,
    propertyType: property.propertyType,
    availability: property.availabilityStatus,
    place: {
      city: property.city,
      region: property.region,
      country: property.country,
      postalCode: property.postalCode,
      precision: property.locationPrecision,
      disclosure,
      addressLine: publicAddress,
    },
    price: resolvePrice(property),
    facts,
    media,
    contactEmail: input.contactEmail,
    rightsAttestedAt: property.rightsAttestedAt ? property.rightsAttestedAt.toISOString() : null,
    publishedAt: input.publishedAt.toISOString(),
    recordVersion: input.recordVersion,
    disclaimer: PUBLIC_DISCLAIMER,
  };
}

/**
 * The single string the public ever sees. D07: exact → full line; street → house number
 * removed; area → city, region and ZIP only. Unknown stays unknown: never a guessed address.
 */
export function locationLabel(snapshot: PublicationSnapshot): string {
  if (snapshot.place.addressLine) {
    return snapshot.place.addressLine;
  }
  const parts = [snapshot.place.city, snapshot.place.region, snapshot.place.postalCode].filter(Boolean);
  const base = parts.join(', ') || 'Location on request';
  return snapshot.place.precision === 'approximate' ? `${base} · approximate location` : base;
}

export function formatPrice(price: SnapshotPrice, currencySymbols: Record<string, string> = {}): string {
  if (price.visibility === 'hidden') return '';
  if (price.visibility === 'on_request') return 'Price on request';
  const symbol = currencySymbols[price.currency] ?? `${price.currency} `;
  const [whole, fraction = ''] = price.amount.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // 480000.00 reads as a spreadsheet. 480,000 reads as a price.
  const cents = fraction.replace(/0+$/, '');
  return `${symbol}${grouped}${cents ? `.${cents.padEnd(2, '0')}` : ''}`;
}

/**
 * Internal review/draft markers that must never appear on a live public page. A published page
 * that calls itself a "private draft" or "probate review required" is a contradiction, so these
 * lines are stripped from public copy at render time (the stored record is left untouched).
 */
const INTERNAL_COPY_MARKER =
  /\b(private\s+draft|probate\s+review\s+required|distribution\s*:\s*private\s+working\s+draft|working\s+draft\s+only|internal\s+review\s+required|not\s+for\s+distribution)\b/i;

/** The description as it may be shown publicly: internal draft/probate markers removed. */
export function publicDescription(snapshot: PublicationSnapshot): string {
  const text = (snapshot.description ?? '').trim();
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .filter((line) => !INTERNAL_COPY_MARKER.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The facts as they may be shown publicly: any fact carrying an internal marker is left out. */
export function publicFacts(snapshot: PublicationSnapshot): SnapshotFact[] {
  return snapshot.facts.filter((fact) => !INTERNAL_COPY_MARKER.test(`${fact.key} ${fact.value}`));
}
