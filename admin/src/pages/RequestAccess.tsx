import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useRequestAccess } from '../hooks/useUsers';

interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
}

function formatLocation(result: GeocodingResult) {
  return [result.name, result.admin1, result.country]
    .filter(Boolean)
    .join(', ');
}

export default function RequestAccess() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const requestAccess = useRequestAccess();
  const [cityQuery, setCityQuery] = useState('');
  const [selectedLocation, setSelectedLocation] =
    useState<GeocodingResult | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState('');
  const hasLocationSearchMenu =
    (isSearching || suggestions.length > 0 || cityQuery.trim().length >= 2) &&
    !selectedLocation;

  const selectedLocationLabel = useMemo(() => {
    if (!selectedLocation) {
      return '';
    }

    return formatLocation(selectedLocation);
  }, [selectedLocation]);

  useEffect(() => {
    const trimmedQuery = cityQuery.trim();

    if (
      trimmedQuery.length < 2 ||
      (selectedLocation && trimmedQuery === selectedLocationLabel)
    ) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);
      setError('');

      try {
        const params = new URLSearchParams({
          name: trimmedQuery,
          count: '6',
          language: 'en',
          format: 'json',
        });
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error('Failed to search locations');
        }

        const data = (await response.json()) as GeocodingResponse;
        setSuggestions(data.results ?? []);
      } catch (searchError) {
        if (
          searchError instanceof DOMException &&
          searchError.name === 'AbortError'
        ) {
          return;
        }

        setSuggestions([]);
        setError('Could not search locations. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [cityQuery, selectedLocation, selectedLocationLabel]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedLocation) {
      setError('Please choose a city from the search results.');
      return;
    }

    try {
      await requestAccess.mutateAsync({
        city: selectedLocationLabel,
        lat: selectedLocation.latitude,
        lon: selectedLocation.longitude,
      });
      navigate('/pending');
    } catch {
      setError('Failed to submit access request. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (user?.role === 'admin' || user?.status === 'approved') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Request Access</h1>
        <p className="mb-6 text-gray-600">
          Choose your location to receive weather alerts.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
              City or location
            </label>
            <div className="relative">
              <input
                id="city"
                type="text"
                value={cityQuery}
                onChange={(e) => {
                  setCityQuery(e.target.value);
                  setSelectedLocation(null);
                }}
                autoComplete="off"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Search for your city"
              />

              {hasLocationSearchMenu && (
                <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                  {isSearching && (
                    <p className="px-3 py-2 text-sm text-gray-500">Searching...</p>
                  )}

                  {!isSearching && suggestions.length === 0 && (
                    <p className="px-3 py-2 text-sm text-gray-500">
                      No matching locations found.
                    </p>
                  )}

                  {!isSearching &&
                    suggestions.map((result) => (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => {
                          setSelectedLocation(result);
                          setCityQuery(formatLocation(result));
                          setSuggestions([]);
                          setError('');
                        }}
                        className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                      >
                        {formatLocation(result)}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>

          {selectedLocation && (
            <div className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-900">
              <p className="font-medium">{selectedLocationLabel}</p>
              <p className="mt-1 text-blue-700">
                Coordinates: {selectedLocation.latitude.toFixed(4)},{' '}
                {selectedLocation.longitude.toFixed(4)}
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={requestAccess.isPending}
            className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {requestAccess.isPending ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
