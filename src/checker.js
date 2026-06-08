const GRAPHQL_URL = 'https://as-portal-a-prod884f86a.azurewebsites.net/graphql';

const QUERY = `
query GetHousingIds($input: GetHousingsInput!) {
  housings(filter: $input) {
    housingRentalObjects {
      rentalObjectId
      isAvailable
      availableFrom
      availableTo
      hasActiveReservation
    }
  }
}
`;

// Builds the GraphQL filter from config. The API filters server-side, and with
// showUnavailable:false it returns ONLY currently-available units that match.
function buildFilter({ units, locations, residenceCategories }) {
  const input = {
    pageSize: 1000,
    showUnavailable: false,
    reservationCode: '',
    includeFilterCounts: false,
  };
  if (units.length > 0) input.rentalObjectIds = units;
  if (locations.length > 0) {
    input.location = locations.map((parent) => ({ parent, children: [] }));
  }
  if (residenceCategories.length > 0) input.residenceCategories = residenceCategories;
  return input;
}

export async function checkAvailability(config) {
  try {
    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: QUERY,
        variables: { input: buildFilter(config) },
      }),
    });

    if (!res.ok) {
      console.error(`[ERROR] GraphQL request failed: HTTP ${res.status}`);
      return [];
    }

    const json = await res.json();

    if (json.errors) {
      console.error('[ERROR] GraphQL errors:', JSON.stringify(json.errors));
      return [];
    }

    const objects = json.data?.housings?.housingRentalObjects;
    if (!Array.isArray(objects)) {
      console.warn('[WARN] Unexpected response structure');
      return [];
    }

    return objects.map((obj) => ({
      id: obj.rentalObjectId,
      isAvailable: obj.isAvailable,
      availableFrom: obj.availableFrom,
      hasActiveReservation: obj.hasActiveReservation,
    }));
  } catch (err) {
    console.error('[ERROR] Availability check failed:', err.message);
    return [];
  }
}
