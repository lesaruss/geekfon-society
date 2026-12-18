// Creates GeekFon Society products in Stripe.
//
//   STRIPE_SECRET_KEY=sk_test_xxx node scripts/setup-stripe.js society
//     GeekFon Society membership (2026-12-12): Society monthly $11 and Founding
//     $111 one-time. Safe to run again: prices are found by lookup_key
//     (lib/societyPlans.ts) and only created when missing, so no price IDs need
//     to go into Vercel. Run with the test key first; run with the live key
//     only after Sean approves going live.
//
//   STRIPE_SECRET_KEY=sk_live_xxx node scripts/setup-stripe.js legacy
//     The original Passport / All Access / Lifetime prices (one-time setup,
//     kept for reference; not idempotent).
//
// The key is read from the environment and never printed.

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const SOCIETY = [
  { lookup_key: 'gfs_society_monthly_v1', unit_amount: 1100, recurring: { interval: 'month' },
    product: { name: 'GeekFon Society Membership', description: 'A seat in GeekFon Society, the artist-first home for AI music. $11 a month, renews monthly until you cancel.' } },
  { lookup_key: 'gfs_society_founding_v1', unit_amount: 11100,
    product: { name: 'GeekFon Society Founding Membership', description: 'Everything a Society Member gets, for good. Sold through January 31, 2027.' } },
];

async function society() {
  for (const p of SOCIETY) {
    const found = await stripe.prices.list({ lookup_keys: [p.lookup_key], active: true, limit: 1 });
    if (found.data[0]) { console.log(`${p.lookup_key}: exists (${found.data[0].id}, ${found.data[0].livemode ? 'live' : 'test'})`); continue; }
    const price = await stripe.prices.create({
      currency: 'usd', unit_amount: p.unit_amount, lookup_key: p.lookup_key,
      ...(p.recurring ? { recurring: p.recurring } : {}),
      product_data: { name: p.product.name, metadata: { brand: 'geekfon-society' } },
      metadata: { brand: 'geekfon-society' },
    });
    await stripe.products.update(price.product, { description: p.product.description });
    console.log(`${p.lookup_key}: created ${price.id} (${price.livemode ? 'live' : 'test'})`);
  }
}

async function legacy() {
  const passport = await stripe.prices.create({
    currency: 'usd', unit_amount: 1100,
    product_data: { name: 'GeekFon Passport', description: 'One-time access. Get in. Explore the Society.' },
  });
  const allAccess = await stripe.prices.create({
    currency: 'usd', unit_amount: 1100, recurring: { interval: 'month' },
    product_data: { name: 'GeekFon All Access', description: 'Full archive, early drops, member community.' },
  });
  const lifetime = await stripe.prices.create({
    currency: 'usd', unit_amount: 11100,
    product_data: { name: 'GeekFon Lifetime', description: 'One payment. In the Society for good.' },
  });
  console.log('Add these to Vercel environment variables:');
  console.log('STRIPE_PRICE_PASSPORT=' + passport.id);
  console.log('STRIPE_PRICE_ALL_ACCESS=' + allAccess.id);
  console.log('STRIPE_PRICE_LIFETIME=' + lifetime.id);
}

const mode = process.argv[2];
if (!process.env.STRIPE_SECRET_KEY) { console.error('STRIPE_SECRET_KEY env var is required.'); process.exit(1); }
if (mode !== 'society' && mode !== 'legacy') { console.error('Usage: node scripts/setup-stripe.js society|legacy'); process.exit(1); }
(mode === 'society' ? society() : legacy()).catch(err => { console.error(err.message); process.exit(1); });
