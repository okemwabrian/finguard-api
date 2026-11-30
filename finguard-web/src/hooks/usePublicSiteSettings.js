import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

const STORAGE_KEY = 'finguard_public_site_settings';

export const DEFAULT_PUBLIC_SITE_SETTINGS = {
  tenantKey: 'default',
  companyName: 'FinGuard',
  phoneNumber: '+254112549445',
  whatsappNumber: '+254112549445',
  contactEmail: 'okemwabrian1350@gmail.com',
  marqueeCards: [
    {
      id: 'business-growth',
      imageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1400&q=85',
      title: 'Room to grow',
      subtitle: 'Flexible financing for your next business milestone.',
    },
    {
      id: 'financial-planning',
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
      title: 'Plan with confidence',
      subtitle: 'Clear information to help you make informed decisions.',
    },
    {
      id: 'customer-care',
      imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1400&q=85',
      title: 'Support when you need it',
      subtitle: 'Our team is here to help you through every step.',
    },
  ],
};

function readCache() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const cache = JSON.parse(stored);
    return cache?.data ? cache : null;
  } catch {
    return null;
  }
}

export function cachePublicSiteSettings(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // The API response remains usable when browser storage is unavailable or full.
  }
}

export default function usePublicSiteSettings() {
  const [cached] = useState(readCache);
  const query = useQuery({
    queryKey: ['publicSiteSettings'],
    queryFn: async () => {
      const { data } = await api.get('/api/public/site-settings');
      cachePublicSiteSettings(data);
      return data;
    },
    initialData: cached?.data,
    initialDataUpdatedAt: cached?.savedAt,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    ...query,
    data: query.data ?? DEFAULT_PUBLIC_SITE_SETTINGS,
  };
}
