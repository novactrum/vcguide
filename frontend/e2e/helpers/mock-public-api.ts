import fs from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

interface SeedPin {
  slug: string;
  titlePt: string;
  titleEn?: string | null;
  descriptionPt: string;
  howToReachPt?: string;
  categorySlug: string;
  regionSlug: string;
  neighborhoodSlug?: string | null;
  x: number;
  y: number;
  elevationHint?: string;
  verified?: boolean;
  isTrackable?: boolean;
  isMissable?: boolean;
  screenshotUrl?: string | null;
  gamePhotoUrl?: string | null;
  realPhotoUrl?: string | null;
}

interface CategoryItem {
  slug: string;
  namePt: string;
  iconKey?: string;
  colorHex?: string;
  isTrackable?: boolean;
}

interface RegionItem {
  slug: string;
  namePt: string;
}

interface PinFeature {
  type: "Feature";
  id: number;
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    id: number;
    slug: string;
    titlePt: string;
    titleEn: string | null;
    descriptionPt: string;
    categorySlug: string;
    categoryNamePt: string;
    iconKey: string;
    colorHex: string;
    regionSlug: string;
    regionNamePt: string;
    neighborhoodSlug: string | null;
    neighborhoodNamePt: string | null;
    x: number;
    y: number;
    elevationHint: string;
    verified: boolean;
    isTrackable: boolean;
    isMissable: boolean;
    hasVideo: boolean;
    videoCount: number;
    screenshotUrl: string | null;
    gamePhotoUrl: string | null;
    realPhotoUrl: string | null;
  };
}

let cachedData: {
  collection: { type: "FeatureCollection"; totalCount: number; features: PinFeature[] };
  bySlug: Map<string, { feature: PinFeature; howToReachPt: string }>;
  fashionConfig: Record<string, unknown>;
} | null = null;

function loadMockFixtures() {
  if (cachedData) return cachedData;
  const configDir = path.resolve(process.cwd(), "../config");
  const pinsSeed = JSON.parse(
    fs.readFileSync(path.join(configDir, "pins.seed.json"), "utf-8")
  ) as { pins: SeedPin[] };
  const categoriesConfig = JSON.parse(
    fs.readFileSync(path.join(configDir, "categories.config.json"), "utf-8")
  ) as { categories: CategoryItem[] };
  const regionsConfig = JSON.parse(
    fs.readFileSync(path.join(configDir, "regions.config.json"), "utf-8")
  ) as { regions: RegionItem[] };
  const fashionConfig = JSON.parse(
    fs.readFileSync(path.join(configDir, "fashion.config.json"), "utf-8")
  ) as Record<string, unknown>;

  const catMap = new Map(categoriesConfig.categories.map((c) => [c.slug, c]));
  const regMap = new Map(regionsConfig.regions.map((r) => [r.slug, r]));

  const requiredSlugs = new Set(["gps-ammu-nation-1", "gps-clothing-3"]);
  const selected: Array<{ pin: SeedPin; idx: number }> = [];
  const seen = new Set<string>();

  for (let i = 0; i < pinsSeed.pins.length; i += 1) {
    const pin = pinsSeed.pins[i]!;
    if (i < 25 || requiredSlugs.has(pin.slug)) {
      if (!seen.has(pin.slug)) {
        selected.push({ pin, idx: i });
        seen.add(pin.slug);
      }
    }
  }

  const bySlug = new Map<string, { feature: PinFeature; howToReachPt: string }>();
  const features: PinFeature[] = selected.map(({ pin, idx }) => {
    const cat = catMap.get(pin.categorySlug);
    const reg = regMap.get(pin.regionSlug);
    const id = idx + 1;
    const feature: PinFeature = {
      type: "Feature",
      id,
      geometry: {
        type: "Point",
        coordinates: [0, 0],
      },
      properties: {
        id,
        slug: pin.slug,
        titlePt: pin.titlePt,
        titleEn: pin.titleEn ?? null,
        descriptionPt: pin.descriptionPt,
        categorySlug: pin.categorySlug,
        categoryNamePt: cat?.namePt ?? pin.categorySlug,
        iconKey: cat?.iconKey ?? "landmark",
        colorHex: cat?.colorHex ?? "#ec4899",
        regionSlug: pin.regionSlug,
        regionNamePt: reg?.namePt ?? pin.regionSlug,
        neighborhoodSlug: pin.neighborhoodSlug ?? null,
        neighborhoodNamePt: null,
        x: pin.x,
        y: pin.y,
        elevationHint: pin.elevationHint ?? "ground",
        verified: Boolean(pin.verified ?? true),
        isTrackable: Boolean(pin.isTrackable ?? cat?.isTrackable ?? true),
        isMissable: Boolean(pin.isMissable ?? false),
        hasVideo: false,
        videoCount: 0,
        screenshotUrl: pin.screenshotUrl ?? null,
        gamePhotoUrl: pin.gamePhotoUrl ?? null,
        realPhotoUrl: pin.realPhotoUrl ?? null,
      },
    };
    bySlug.set(pin.slug, { feature, howToReachPt: pin.howToReachPt ?? "" });
    return feature;
  });

  cachedData = {
    collection: {
      type: "FeatureCollection",
      totalCount: features.length,
      features,
    },
    bySlug,
    fashionConfig,
  };
  return cachedData;
}

export async function installPublicApiMocks(page: Page): Promise<void> {
  const { collection, bySlug, fashionConfig } = loadMockFixtures();

  await page.route("**/v1/public/telemetry*", async (route) => {
    await route.fulfill({ status: 204 });
  });

  await page.route("**/v1/public/neighborhoods*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          type: "FeatureCollection",
          totalCount: 0,
          features: [],
        },
      }),
    });
  });

  await page.route("**/v1/public/fashion/config", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: fashionConfig }),
    });
  });

  await page.route("**/v1/public/fashion/stores/*/items*", async (route) => {
    const url = new URL(route.request().url());
    const match = url.pathname.match(/\/stores\/([^/]+)\/items/);
    const storePinSlug = match ? decodeURIComponent(match[1]!) : "";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          storePinSlug,
          items: [],
          totalCount: 0,
        },
      }),
    });
  });

  await page.route(/\/v1\/public\/pins(?:\?.*)?$/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: collection }),
    });
  });

  await page.route(/\/v1\/public\/pins\/([^/?]+)/, async (route) => {
    const url = new URL(route.request().url());
    const parts = url.pathname.split("/").filter(Boolean);
    const slug = decodeURIComponent(parts[parts.length - 1] ?? "");
    const found = bySlug.get(slug);
    if (!found) {
      await route.fulfill({
        status: 404,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "https://api.vcguide.com.br/errors/not-found",
          title: "Não encontrado",
          status: 404,
          detail: `Pin ${slug} not found in mock fixtures.`,
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          pin: {
            ...found.feature.properties,
            howToReachPt: found.howToReachPt,
            videos: [],
            tips: [],
          },
        },
      }),
    });
  });
}
