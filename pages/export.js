import { useEffect } from 'react';
import { useRouter } from 'next/router';
export default function Export() {
  const router = useRouter();
  useEffect(() => { router.replace('/campaigns'); }, []);
  return null;
}
