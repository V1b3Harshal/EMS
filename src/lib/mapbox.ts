// lib/mapbox.ts
export async function reverseGeocodeFromMapbox(lat: number, lng: number): Promise<string> {
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  if (!accessToken) {
    console.warn("Mapbox token missing");
    return "Mapbox token missing";
  }

  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${accessToken}`;
  
  // High-performance timeout protocol
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500); // 3.5s timeout

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.error("Failed to fetch address from Mapbox");
      return "Failed to fetch address";
    }

    const data = await res.json();
    return data.features?.[0]?.place_name || "No address found";
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.warn("Mapbox geocoding timed out");
      return "Address resolution timed out";
    }
    console.error("Geocoding Error:", error);
    return "Geocoding failure";
  } finally {
    clearTimeout(timeoutId);
  }
}
