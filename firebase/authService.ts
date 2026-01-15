import { 
  sendEmailVerification, 
  sendPasswordResetEmail, 
  updateEmail,
  verifyBeforeUpdateEmail,
  User,
  AuthError
} from 'firebase/auth';
import { auth } from './config';

export const authService = {
  // Send email verification
  async sendVerificationEmail(user: User): Promise<void> {
    try {
      await sendEmailVerification(user);
    } catch (error: any) {
      console.error('Error sending verification email:', error);
      throw new Error(error.message || 'Failed to send verification email');
    }
  },

  // Send password reset email
  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      console.error('Error sending password reset:', error);
      throw new Error(error.message || 'Failed to send password reset email');
    }
  },

  // Verify email before update
  async verifyAndUpdateEmail(user: User, newEmail: string): Promise<void> {
    try {
      await verifyBeforeUpdateEmail(user, newEmail);
    } catch (error: any) {
      console.error('Error updating email:', error);
      throw new Error(error.message || 'Failed to update email');
    }
  },

  // Check if email is verified
  isEmailVerified(user: User): boolean {
    return user.emailVerified;
  },

  // Get verification error message
  getVerificationErrorMessage(error: any): string {
    switch (error.code) {
      case 'auth/too-many-requests':
        return 'Too many requests. Please try again later.';
      case 'auth/user-not-found':
        return 'No user found with this email.';
      case 'auth/invalid-email':
        return 'Invalid email address.';
      default:
        return error.message || 'An error occurred. Please try again.';
    }
  }
};