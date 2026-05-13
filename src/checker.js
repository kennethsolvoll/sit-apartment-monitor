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

export async function checkAvailability(unitIds) {
  try {
    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          input: {
            rentalObjectIds: unitIds,
            showUnavailable: true,
            reservationCode: '',
            includeFilterCounts: false,
          },
        },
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
