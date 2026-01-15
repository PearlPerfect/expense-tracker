import { auth } from '@/firebase/config';

export const requireAuth = async () => {
  const user = auth.currentUser;
  
  if (!user) {
    return { redirect: '/login' };
  }
  
  // Check if email is verified (optional)
  if (!user.emailVerified) {
    // You can redirect to verification page or allow access with warning
    return { 
      user, 
      warning: 'Please verify your email to access all features.' 
    };
  }
  
  return { user };
};