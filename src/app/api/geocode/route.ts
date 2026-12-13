import { NextRequest, NextResponse } from "next/server";
import type { GeocodeCandidate } from "@/types/crm";

interface GeocodeRequestBody {
  query?: string;
  address?: string;
  city?: string;
  country?: string;
}

interface MapboxFeature {
  place_name: string;
  center: [number, number];
  text?: string;
  context?: Array<{ id: string; text: string }>;
}

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    house_number?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    country?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GeocodeRequestBody;
    const parts = [body.query, body.address, body.city, body.country]
      .map((s) => (s ?? "").trim())
      .filter(Boolean);

    const searchQuery = parts.join(", ");
    if (!searchQuery) {
      return NextResponse.json(
        { error: "Please provide an address, city, or country to geocode." },
        { status: 400 }
      );
    }

    const mapboxToken =
      process.env.MAPBOX_ACCESS_TOKEN ||
      process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

    if (mapboxToken) {
      const encoded = encodeURIComponent(searchQuery);
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?limit=5&access_token=${encodeURIComponent(
        mapboxToken
      )}`;

      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (response.ok) {
        const data = (await response.json()) as { features?: MapboxFeature[] };
        const candidates: GeocodeCandidate[] = (data.features ?? [])
          .filter(
            (f) =>
              Array.isArray(f.center) &&
              f.center.length === 2 &&
              Number.isFinite(f.center[0]) &&
              Number.isFinite(f.center[1])
          )
          .map((f) => {
            const cityCtx = f.context?.find(
              (c) => c.id.startsWith("place.") || c.id.startsWith("locality.")
            );
            const countryCtx = f.context?.find((c) =>
              c.id.startsWith("country.")
            );
            return {
              place_name: f.place_name,
              longitude: f.center[0],
              latitude: f.center[1],
              address: body.address?.trim() || f.text || f.place_name,
              city: cityCtx?.text || body.city?.trim() || "",
              country: countryCtx?.text || body.country?.trim() || "",
              provider: "mapbox",
            };
          });

        return NextResponse.json({ candidates });
      }
    }

    // Fallback to OpenStreetMap Nominatim when Mapbox token is not configured
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(
      searchQuery
    )}`;

    const nomResponse = await fetch(nominatimUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": "GlobeBusinessManager3D/1.0 (commercial-crm-geocoder)",
      },
      cache: "no-store",
    });

    if (!nomResponse.ok) {
      return NextResponse.json(
        { error: "Geocoding service returned an error. Please try again." },
        { status: 502 }
      );
    }

    const nomData = (await nomResponse.json()) as NominatimResult[];
    const candidates: GeocodeCandidate[] = nomData
      .map((item): GeocodeCandidate | null => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const addrObj = item.address;
        const streetLine = [addrObj?.house_number, addrObj?.road]
          .filter(Boolean)
          .join(" ");
        const resolvedCity =
          addrObj?.city ||
          addrObj?.town ||
          addrObj?.village ||
          addrObj?.municipality ||
          body.city?.trim() ||
          "";
        const resolvedCountry =
          addrObj?.country || body.country?.trim() || "";

        return {
          place_name: item.display_name,
          latitude: lat,
          longitude: lng,
          address: streetLine || body.address?.trim() || item.display_name,
          city: resolvedCity,
          country: resolvedCountry,
          provider: "nominatim" as const,
        };
      })
      .filter((c): c is GeocodeCandidate => c !== null);

    return NextResponse.json({ candidates });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to geocode address";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
