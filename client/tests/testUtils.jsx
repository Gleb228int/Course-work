import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SettingsProvider } from '../src/context/SettingsContext.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import App from '../src/App.jsx';

export function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <SettingsProvider>
        <AuthProvider>
          <App />
          <Toaster />
        </AuthProvider>
      </SettingsProvider>
    </MemoryRouter>,
  );
}

export function axiosError(status, data) {
  const error = new Error(`Request failed with status ${status}`);
  error.response = { status, data };
  error.config = { url: '' };
  return error;
}
