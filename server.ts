import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

interface ServerProduct {
  id: string;
  name: string;
  description: string;
  amountCents: number;
  credits: number;
  grantsSolarPass: boolean;
  planes?: string[];
  fonts?: string[];
  trails?: string[];
  hudThemes?: string[];
}

// Authoritative server-side catalog — client prices & grants are never trusted
const CATALOG: Record<string, ServerProduct> = {
  solar_pass_vip: {
    id: 'solar_pass_vip',
    name: 'Solar Drift — Solar Pass VIP',
    description: 'Lifetime 2x Solar Credits, Phantom Gold livery, 1 free revive per run, and +500 bonus SC.',
    amountCents: 499,
    credits: 500,
    grantsSolarPass: true,
  },
  pack_starter_600: {
    id: 'pack_starter_600',
    name: 'Solar Drift — Starter Cell Pack (600 SC)',
    description: '600 Solar Credits for craft upgrades and liveries.',
    amountCents: 199,
    credits: 600,
    grantsSolarPass: false,
  },
  pack_vault_1800: {
    id: 'pack_vault_1800',
    name: 'Solar Drift — Canyon Vault (1,800 SC)',
    description: '1,800 Solar Credits including +20% bonus.',
    amountCents: 499,
    credits: 1800,
    grantsSolarPass: false,
  },
  pack_treasury_4200: {
    id: 'pack_treasury_4200',
    name: 'Solar Drift — Apex Treasury (4,200 SC)',
    description: '4,200 Solar Credits including +40% bonus.',
    amountCents: 999,
    credits: 4200,
    grantsSolarPass: false,
  },

  // === VALUE BUNDLES (IAP EXCLUSIVE) ===
  bundle_apex_fleet: {
    id: 'bundle_apex_fleet',
    name: 'Solar Drift — Apex Fleet Pack',
    description: 'Unlocks all 3 premium IAP 3D aircraft models + 1,000 bonus Solar Credits.',
    amountCents: 999,
    credits: 1000,
    grantsSolarPass: false,
    planes: ['NEEDLE_X9', 'TITAN_GUNSHIP', 'SERAPH_SOLAR'],
  },
  bundle_typography_studio: {
    id: 'bundle_typography_studio',
    name: 'Solar Drift — Master Typography Pack',
    description: 'Unlocks all 3 premium IAP display font packs + 300 bonus SC.',
    amountCents: 449,
    credits: 300,
    grantsSolarPass: false,
    fonts: ['SYNE_AVANT', 'PRESS_START_RETRO', 'CINZEL_APEX'],
  },
  bundle_fx_cockpit: {
    id: 'bundle_fx_cockpit',
    name: 'Solar Drift — FX & Cockpit Ultimate',
    description: 'Unlocks all premium IAP plasma trails (incl. Prismatic) + VIP HUD themes + 400 SC.',
    amountCents: 599,
    credits: 400,
    grantsSolarPass: false,
    trails: ['PLASMA_CRIMSON', 'PLASMA_VIOLET', 'PLASMA_PRISM'],
    hudThemes: ['HUD_CYBER', 'HUD_GOLD'],
  },

  // === PREMIUM 3D PLANES (IAP EXCLUSIVE) ===
  plane_needle_x9: {
    id: 'plane_needle_x9',
    name: 'Solar Drift — Needle X-9 Formula Jet',
    description: 'Forward-swept triple-turbine Mach jet (+10% Nitro top surge).',
    amountCents: 399,
    credits: 0,
    grantsSolarPass: false,
    planes: ['NEEDLE_X9'],
  },
  plane_titan_gunship: {
    id: 'plane_titan_gunship',
    name: 'Solar Drift — Titan Twin-Boom Interceptor',
    description: 'Armored twin-fuselage quad-thruster craft (+1 max shield slot).',
    amountCents: 499,
    credits: 0,
    grantsSolarPass: false,
    planes: ['TITAN_GUNSHIP'],
  },
  plane_seraph_solar: {
    id: 'plane_seraph_solar',
    name: 'Solar Drift — Seraph Halo Mythic Wing',
    description: 'Exotic orbital ring-wing craft with rotating gyro halo (+1 shield, +10% surge & agility).',
    amountCents: 699,
    credits: 0,
    grantsSolarPass: false,
    planes: ['SERAPH_SOLAR'],
  },

  // === PREMIUM TYPOGRAPHY PACKS (IAP EXCLUSIVE) ===
  font_syne_avant: {
    id: 'font_syne_avant',
    name: 'Solar Drift — Syne Motorsport Typography',
    description: 'Ultra-wide editorial motorsport headline & Space Mono telemetry pack.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    fonts: ['SYNE_AVANT'],
  },
  font_press_start_retro: {
    id: 'font_press_start_retro',
    name: 'Solar Drift — Arcade 8-Bit Typography',
    description: 'Authentic retro coin-op pixel display font for score & callouts.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    fonts: ['PRESS_START_RETRO'],
  },
  font_cinzel_apex: {
    id: 'font_cinzel_apex',
    name: 'Solar Drift — Cinzel Royal Gold Typography',
    description: 'Chiseled luxury serif typography with gold-leaf gradient title sheen.',
    amountCents: 249,
    credits: 0,
    grantsSolarPass: false,
    fonts: ['CINZEL_APEX'],
  },

  // === PREMIUM PLASMA TRAILS (IAP EXCLUSIVE) ===
  trail_plasma_crimson: {
    id: 'trail_plasma_crimson',
    name: 'Solar Drift — Crimson Overburn Trail',
    description: 'Aggressive ruby-red military jet afterburner cone.',
    amountCents: 149,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_CRIMSON'],
  },
  trail_plasma_violet: {
    id: 'trail_plasma_violet',
    name: 'Solar Drift — Void Hyperdrive Trail',
    description: 'Deep ultraviolet quantum warp-core exhaust.',
    amountCents: 149,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_VIOLET'],
  },
  trail_plasma_prism: {
    id: 'trail_plasma_prism',
    name: 'Solar Drift — Prismatic Spectrum Trail',
    description: 'Animated full-spectrum rainbow plasma exhaust & dynamic engine light.',
    amountCents: 299,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_PRISM'],
  },

  // === PREMIUM HUD THEMES (IAP EXCLUSIVE) ===
  hud_cyber_violet: {
    id: 'hud_cyber_violet',
    name: 'Solar Drift — Violet Synth HUD Theme',
    description: 'Electric ultraviolet & sky-cyan twilight telemetry palette.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_CYBER'],
  },
  hud_imperial_gold: {
    id: 'hud_imperial_gold',
    name: 'Solar Drift — Imperial Gold HUD Theme',
    description: 'Luxury champagne-gold VIP telemetry bars & accents.',
    amountCents: 299,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_GOLD'],
  },
};

function getStripeKey(): string | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || key === 'MY_STRIPE_SECRET_KEY') return null;
  return key;
}

function getSafeBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to request host
    }
  }
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/store/catalog', (_req, res) => {
    res.json({
      stripeConfigured: Boolean(getStripeKey()),
      products: Object.values(CATALOG),
    });
  });

  app.post('/api/checkout/create-session', async (req, res) => {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const uid = typeof req.body?.uid === 'string' ? req.body.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) : 'guest';

    const product = CATALOG[productId];
    if (!product) {
      res.status(400).json({ error: 'Unknown product ID.' });
      return;
    }

    const stripeKey = getStripeKey();
    if (!stripeKey) {
      res.status(200).json({
        configured: false,
        mode: 'sandbox_ready',
        message: 'Add STRIPE_SECRET_KEY in AI Studio Secrets to enable live Stripe Checkout.',
      });
      return;
    }

    try {
      const baseUrl = getSafeBaseUrl(req);
      const form = new URLSearchParams();
      form.set('mode', 'payment');
      form.set('success_url', `${baseUrl}/?checkout_session_id={CHECKOUT_SESSION_ID}`);
      form.set('cancel_url', `${baseUrl}/?checkout_canceled=1`);
      form.set('line_items[0][quantity]', '1');
      form.set('line_items[0][price_data][currency]', 'usd');
      form.set('line_items[0][price_data][unit_amount]', String(product.amountCents));
      form.set('line_items[0][price_data][product_data][name]', product.name);
      form.set('line_items[0][price_data][product_data][description]', product.description);
      form.set('metadata[productId]', product.id);
      form.set('metadata[uid]', uid);

      const stripeResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });

      const data = (await stripeResp.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };

      if (!stripeResp.ok || !data.url || !data.id) {
        res.status(502).json({
          error: data.error?.message || 'Unable to create Stripe checkout session.',
        });
        return;
      }

      res.json({
        configured: true,
        sessionId: data.id,
        url: data.url,
      });
    } catch (err) {
      console.error('Stripe checkout session error:', err);
      res.status(500).json({ error: 'Payment service temporarily unavailable.' });
    }
  });

  app.post('/api/checkout/verify-session', async (req, res) => {
    const sessionId =
      typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';

    if (!/^cs_[a-zA-Z0-9_]{10,120}$/.test(sessionId)) {
      res.status(400).json({ error: 'Invalid checkout session identifier.' });
      return;
    }

    const stripeKey = getStripeKey();
    if (!stripeKey) {
      res.status(503).json({ error: 'Stripe is not configured on the server.' });
      return;
    }

    try {
      const stripeResp = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          headers: {
            Authorization: `Bearer ${stripeKey}`,
          },
        }
      );

      const session = (await stripeResp.json()) as {
        id?: string;
        payment_status?: string;
        metadata?: { productId?: string; uid?: string };
      };

      if (!stripeResp.ok || session.payment_status !== 'paid') {
        res.status(402).json({ verified: false, error: 'Payment has not completed.' });
        return;
      }

      const productId = session.metadata?.productId || '';
      const product = CATALOG[productId];
      if (!product) {
        res.status(404).json({ verified: false, error: 'Purchased item not found in catalog.' });
        return;
      }

      res.json({
        verified: true,
        sessionId: session.id,
        product,
      });
    } catch (err) {
      console.error('Stripe verification error:', err);
      res.status(500).json({ error: 'Unable to verify checkout session.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        cors: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Solar Drift server running on port ${PORT}`);
  });
}

void startServer();
