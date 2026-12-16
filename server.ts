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
  restoresHull?: boolean;
  planes?: string[];
  topographies?: string[];
  trails?: string[];
  hudThemes?: string[];
}

// Authoritative server-side catalog — client prices & grants are never trusted
const CATALOG: Record<string, ServerProduct> = {
  solar_pass_vip: {
    id: 'solar_pass_vip',
    name: 'Solar Drift — Solar Pass VIP',
    description:
      'Lifetime 2x Solar Credits, Phantom Gold livery, 100% hull restore, 1 free revive per run, mode unlocks, and +12,000 SC.',
    amountCents: 299,
    credits: 12000,
    grantsSolarPass: true,
    restoresHull: true,
  },
  repair_kit_instant: {
    id: 'repair_kit_instant',
    name: 'Solar Drift — Instant Repair Kit',
    description: 'Immediate 100% aircraft hull overhaul + 4,000 Solar Credits.',
    amountCents: 69,
    credits: 4000,
    grantsSolarPass: false,
    restoresHull: true,
  },
  pack_starter_15k: {
    id: 'pack_starter_15k',
    name: 'Solar Drift — Starter Cell Pack (15,000 SC)',
    description: '15,000 Solar Credits for craft upgrades, repairs, and liveries.',
    amountCents: 99,
    credits: 15000,
    grantsSolarPass: false,
  },
  pack_vault_45k: {
    id: 'pack_vault_45k',
    name: 'Solar Drift — Canyon Vault (45,000 SC)',
    description: '45,000 Solar Credits including +20% bonus.',
    amountCents: 249,
    credits: 45000,
    grantsSolarPass: false,
  },
  pack_treasury_120k: {
    id: 'pack_treasury_120k',
    name: 'Solar Drift — Apex Treasury (120,000 SC)',
    description: '120,000 Solar Credits including +40% bonus.',
    amountCents: 499,
    credits: 120000,
    grantsSolarPass: false,
  },

  // === VALUE BUNDLES (IAP EXCLUSIVE) ===
  bundle_apex_fleet: {
    id: 'bundle_apex_fleet',
    name: 'Solar Drift — Apex Fleet Pack',
    description: 'Unlocks all 5 premium IAP 3D aircraft models + 15,000 bonus Solar Credits.',
    amountCents: 699,
    credits: 15000,
    grantsSolarPass: false,
    planes: ['NEEDLE_X9', 'TITAN_GUNSHIP', 'PHANTOM_MANTA', 'SERAPH_SOLAR', 'APEX_VALHALLA'],
  },
  bundle_world_atlas: {
    id: 'bundle_world_atlas',
    name: 'Solar Drift — World Atlas Topography',
    description: 'Unlocks all 4 premium IAP 3D landscape topographies + 8,000 bonus SC.',
    amountCents: 399,
    credits: 8000,
    grantsSolarPass: false,
    topographies: ['GLACIAL_FJORD', 'OBSIDIAN_CALDERA', 'MARS_VALLES', 'NEBULA_CITADEL'],
  },
  bundle_fx_cockpit: {
    id: 'bundle_fx_cockpit',
    name: 'Solar Drift — FX & Cockpit Ultimate',
    description: 'Unlocks all 4 premium IAP plasma trails + all 4 premium HUD themes + 6,000 SC.',
    amountCents: 399,
    credits: 6000,
    grantsSolarPass: false,
    trails: ['PLASMA_CRIMSON', 'PLASMA_VIOLET', 'PLASMA_GOLD_NOVA', 'PLASMA_PRISM'],
    hudThemes: ['HUD_CYBER', 'HUD_ARCTIC', 'HUD_GOLD', 'HUD_OBSIDIAN'],
  },
  bundle_repair_overhaul: {
    id: 'bundle_repair_overhaul',
    name: 'Solar Drift — Emergency Overhaul Kit',
    description: 'Instant 100% aircraft hull restore + 5,000 bonus Solar Credits.',
    amountCents: 99,
    credits: 5000,
    grantsSolarPass: false,
    restoresHull: true,
  },

  // === PREMIUM 3D PLANES (IAP EXCLUSIVE) ===
  plane_needle_x9: {
    id: 'plane_needle_x9',
    name: 'Solar Drift — Needle X-9 Formula Jet',
    description:
      '+1 Shield, +14% Speed, +22% Surge, 1.35x SC, -20% hull wear, and instant Hyper Mach access.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    planes: ['NEEDLE_X9'],
  },
  plane_titan_gunship: {
    id: 'plane_titan_gunship',
    name: 'Solar Drift — Titan Twin-Boom Interceptor',
    description:
      '+2 Shields, +16% Speed, -35% hull wear, 1.5x SC, 3s launch shield, and Hyper Mach access.',
    amountCents: 249,
    credits: 0,
    grantsSolarPass: false,
    planes: ['TITAN_GUNSHIP'],
  },
  plane_phantom_manta: {
    id: 'plane_phantom_manta',
    name: 'Solar Drift — Phantom Manta Flying Wing',
    description:
      '+2 Shields, +20% Speed, +28% Surge & Agility, 1.7x SC, 5s overdrive launch, unlocks Apex Overdrive (2.5x SC).',
    amountCents: 299,
    credits: 0,
    grantsSolarPass: false,
    planes: ['PHANTOM_MANTA'],
  },
  plane_seraph_solar: {
    id: 'plane_seraph_solar',
    name: 'Solar Drift — Seraph Halo Mythic Wing',
    description:
      '+3 Shields, +26% Speed, 2.0x SC, -55% wear, 1 free revive/run, 7s overdrive, unlocks all modes.',
    amountCents: 349,
    credits: 0,
    grantsSolarPass: false,
    planes: ['SERAPH_SOLAR'],
  },
  plane_apex_valhalla: {
    id: 'plane_apex_valhalla',
    name: 'Solar Drift — Apex Valhalla Flagship',
    description:
      '+4 Shields, +34% Speed, 2.6x SC, 10s overdrive, 2 free revives/run, -70% wear, Sovereign All-Access.',
    amountCents: 499,
    credits: 0,
    grantsSolarPass: false,
    planes: ['APEX_VALHALLA'],
  },

  // === PREMIUM 3D TOPOGRAPHY LANDSCAPES (IAP EXCLUSIVE) ===
  topo_glacial_fjord: {
    id: 'topo_glacial_fjord',
    name: 'Solar Drift — Glacial Fjord Topography',
    description: 'Arctic ice cliffs with 1.40x SC, 1.25x Score, and -15% cryo hull wear.',
    amountCents: 99,
    credits: 0,
    grantsSolarPass: false,
    topographies: ['GLACIAL_FJORD'],
  },
  topo_obsidian_caldera: {
    id: 'topo_obsidian_caldera',
    name: 'Solar Drift — Obsidian Caldera Topography',
    description: 'Volcanic basalt trench with 1.60x SC, 1.40x Score, and +20% thermal nitro recharge.',
    amountCents: 149,
    credits: 0,
    grantsSolarPass: false,
    topographies: ['OBSIDIAN_CALDERA'],
  },
  topo_mars_valles: {
    id: 'topo_mars_valles',
    name: 'Solar Drift — Mars Valles Topography',
    description: 'Off-world mega chasm with 1.85x SC, 1.60x Score, and +16% low-gravity jump boost.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    topographies: ['MARS_VALLES'],
  },
  topo_nebula_citadel: {
    id: 'topo_nebula_citadel',
    name: 'Solar Drift — Nebula Citadel Topography',
    description: 'Deep-space crystalline rift with 2.25x SC, 1.90x Score, +28% recharge, and -22% hull wear.',
    amountCents: 249,
    credits: 0,
    grantsSolarPass: false,
    topographies: ['NEBULA_CITADEL'],
  },

  // === PREMIUM PLASMA TRAILS (IAP EXCLUSIVE) ===
  trail_plasma_crimson: {
    id: 'trail_plasma_crimson',
    name: 'Solar Drift — Crimson Overburn Trail',
    description: 'Ruby military afterburner: +10% Nitro Surge, -16% Drain, +12% SC.',
    amountCents: 99,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_CRIMSON'],
  },
  trail_plasma_violet: {
    id: 'trail_plasma_violet',
    name: 'Solar Drift — Void Hyperdrive Trail',
    description: 'Deep ultraviolet quantum warp-core exhaust.',
    amountCents: 99,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_VIOLET'],
  },
  trail_plasma_gold_nova: {
    id: 'trail_plasma_gold_nova',
    name: 'Solar Drift — Supernova Gold Trail',
    description: 'Molten white-gold royal jet thruster plume.',
    amountCents: 129,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_GOLD_NOVA'],
  },
  trail_plasma_prism: {
    id: 'trail_plasma_prism',
    name: 'Solar Drift — Prismatic Spectrum Trail',
    description: 'Animated full-spectrum rainbow plasma exhaust & dynamic engine light.',
    amountCents: 149,
    credits: 0,
    grantsSolarPass: false,
    trails: ['PLASMA_PRISM'],
  },

  // === PREMIUM HUD THEMES (IAP EXCLUSIVE) ===
  hud_cyber_violet: {
    id: 'hud_cyber_violet',
    name: 'Solar Drift — Violet Synth HUD Theme',
    description: 'Electric ultraviolet & sky-cyan twilight telemetry palette.',
    amountCents: 99,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_CYBER'],
  },
  hud_arctic_glass: {
    id: 'hud_arctic_glass',
    name: 'Solar Drift — Arctic Pulse HUD Theme',
    description: 'Crisp glacier ice-blue cockpit instrumentation.',
    amountCents: 129,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_ARCTIC'],
  },
  hud_imperial_gold: {
    id: 'hud_imperial_gold',
    name: 'Solar Drift — Imperial Gold HUD Theme',
    description: 'Luxury champagne-gold VIP telemetry bars & accents.',
    amountCents: 149,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_GOLD'],
  },
  hud_obsidian_rose: {
    id: 'hud_obsidian_rose',
    name: 'Solar Drift — Obsidian Rose HUD Theme',
    description: 'Stealth rose-gold & copper luxury interceptor HUD.',
    amountCents: 199,
    credits: 0,
    grantsSolarPass: false,
    hudThemes: ['HUD_OBSIDIAN'],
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
    const uid =
      typeof req.body?.uid === 'string'
        ? req.body.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128)
        : 'guest';

    const product = CATALOG[productId];
    if (!product) {
      res.status(400).json({ error: 'Unknown product ID.' });
      return;
    }

    const stripeKey = getStripeKey();
    if (!stripeKey) {
      res.status(503).json({
        configured: false,
        error: 'Live payment checkout is currently unavailable. Please configure Stripe.',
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

  app.get(['/privacy-policy', '/privacy-policy.html'], (_req, res) => {
    const prodFile = path.resolve(__dirname, 'dist', 'privacy-policy.html');
    const pubFile = path.resolve(__dirname, 'public', 'privacy-policy.html');
    const target = isProduction && fs.existsSync(prodFile) ? prodFile : pubFile;
    if (fs.existsSync(target)) {
      res.sendFile(target);
    } else {
      res.status(404).send('Privacy Policy not found.');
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
