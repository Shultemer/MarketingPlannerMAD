import '../styles/globals.css';
import { Toaster } from 'react-hot-toast';
import { UserProvider } from '../lib/UserContext';

export default function App({ Component, pageProps }) {
  return (
    <UserProvider>
      <Component {...pageProps} />
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
    </UserProvider>
  );
}
