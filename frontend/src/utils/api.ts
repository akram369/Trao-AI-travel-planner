const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface RequestOptions extends RequestInit {
  token?: string;
}

const getHeaders = (options?: RequestOptions): HeadersInit => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Get token from localStorage if available
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return headers;
};

export const api = {
  get: async (endpoint: string, options?: RequestOptions) => {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      method: 'GET',
      headers: { ...getHeaders(options), ...options?.headers },
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `GET request failed with status ${res.status}`);
    }
    return res.json();
  },

  post: async (endpoint: string, data: any, options?: RequestOptions) => {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      method: 'POST',
      headers: { ...getHeaders(options), ...options?.headers },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `POST request failed with status ${res.status}`);
    }
    return res.json();
  },

  put: async (endpoint: string, data: any, options?: RequestOptions) => {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      method: 'PUT',
      headers: { ...getHeaders(options), ...options?.headers },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `PUT request failed with status ${res.status}`);
    }
    return res.json();
  },

  delete: async (endpoint: string, options?: RequestOptions) => {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      method: 'DELETE',
      headers: { ...getHeaders(options), ...options?.headers },
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `DELETE request failed with status ${res.status}`);
    }
    return res.json();
  },
};
