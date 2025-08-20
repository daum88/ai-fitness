// Development authentication utility
// This automatically logs in with default credentials for testing

export const setDevToken = async () => {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'mattiasdaum@gmail.com',
        password: 'Password123'
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.token) {
        // Set all possible token variations for compatibility
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('fitlog_token', data.token);
        localStorage.setItem('token', data.token);
        console.log('✅ Development token set successfully');
        return true;
      }
    }
  } catch (error) {
    console.error('❌ Failed to set development token:', error);
  }
  return false;
};

export const getValidToken = (): string | null => {
  return localStorage.getItem('authToken') || 
         localStorage.getItem('fitlog_token') || 
         localStorage.getItem('token');
};

export const isAuthenticated = (): boolean => {
  return !!getValidToken();
};
