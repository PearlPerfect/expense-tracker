import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  updateDoc, 
  doc, 
  deleteDoc,
  Timestamp,
  DocumentData,
  QuerySnapshot,
  getCountFromServer
} from 'firebase/firestore';
import { db } from './config';

interface VerificationCode {
  id?: string;
  userId: string;
  email: string;
  code: string;
  expiresAt: Date;
  verified: boolean;
  createdAt: Date;
}

const verificationCodesCollection = collection(db, 'verification_codes');

export const verificationService = {
  generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async createVerificationCode(userId: string, email: string): Promise<VerificationCode> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const rateLimitQuery = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('createdAt', '>=', Timestamp.fromDate(oneHourAgo))
      );
      
      const rateLimitSnapshot = await getCountFromServer(rateLimitQuery);
      if (rateLimitSnapshot.data().count >= 5) {
        throw new Error('Too many verification attempts. Please try again later.');
      }
      await this.deleteUserVerificationCodes(userId);
      
      const code = this.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); 
      const docRef = await addDoc(verificationCodesCollection, {
        userId,
        email,
        code,
        expiresAt: Timestamp.fromDate(expiresAt),
        verified: false,
        createdAt: Timestamp.now(),
      });
      
      return {
        id: docRef.id,
        userId,
        email,
        code,
        expiresAt,
        verified: false,
        createdAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating verification code:', error);
      throw error;
    }
  },

  async sendVerificationEmail(email: string, code: string): Promise<void> {
    try {
      const emailjs = (await import('@emailjs/browser')).default;
      const EMAILJS_PUBLIC_KEY = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY_HERE';
      const EMAILJS_SERVICE_ID = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID_HERE';
      const EMAILJS_TEMPLATE_ID = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID || 'YOUR_TEMPLATE_ID_HERE';
      
      // Initialize EmailJS
      emailjs.init(EMAILJS_PUBLIC_KEY);
      
      const templateParams = {
        to_email: email,
        verification_code: code,
        to_name: email.split('@')[0],
        app_name: 'Expense Tracker',
        expiry_minutes: 10,
        support_email: 'support@yourapp.com',
        current_year: new Date().getFullYear(),
      };

      const response = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams
      );
      
      console.log('Email sent successfully:', response);
      return;
      
    } catch (error: any) {
      console.error('Error sending verification email:', error);
      
      // If EmailJS fails in production, we should log it but not crash the app
      // Users can still see the code in the app interface
      const errorMessage = error.text || error.message || 'Failed to send email';
      
      // For production, you might want to use a different error handling strategy
      if (process.env.NODE_ENV === 'production') {
        // Log to your error monitoring service (Sentry, etc.)
        console.error('Email sending failed:', {
          email,
          error: errorMessage,
          timestamp: new Date().toISOString()
        });
        
        // Don't throw the error in production - let the user continue
        // The code is stored in Firestore and can be entered manually
      } else {
        // In development, show the code
        console.log(`Development mode - Verification code for ${email}: ${code}`);
        if (typeof window !== 'undefined') {
          alert(`Verification Code: ${code}\n\n(Email service error: ${errorMessage})`);
        }
      }
    }
  },

  // Verify the code
  async verifyCode(userId: string, code: string): Promise<{ success: boolean; message?: string }> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('code', '==', code)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      if (querySnapshot.empty) {
        return { 
          success: false, 
          message: 'Invalid verification code. Please check and try again.' 
        };
      }
      
      const verificationDoc = querySnapshot.docs[0];
      const data = verificationDoc.data();
      
      // Check if code is expired
      const expiresAt = data.expiresAt.toDate();
      if (expiresAt < new Date()) {
        await deleteDoc(verificationDoc.ref);
        return { 
          success: false, 
          message: 'Verification code has expired. Please request a new code.' 
        };
      }
      
      // Check if already verified
      if (data.verified === true) {
        return { 
          success: true, 
          message: 'Email already verified.' 
        };
      }
      
      // Mark as verified
      await updateDoc(verificationDoc.ref, {
        verified: true,
        verifiedAt: Timestamp.now(),
      });
      
      // Clean up other verification codes for this user
      await this.deleteUserVerificationCodes(userId);
      
      return { success: true };
      
    } catch (error) {
      console.error('Error verifying code:', error);
      return { 
        success: false, 
        message: 'An error occurred while verifying your code. Please try again.' 
      };
    }
  },

  // Get verification status
  async isUserVerified(userId: string): Promise<boolean> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('verified', '==', true)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.error('Error checking verification status:', error);
      return false;
    }
  },

  // Delete all verification codes for a user
  async deleteUserVerificationCodes(userId: string): Promise<void> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('verified', '==', false) // Only delete unverified codes
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    } catch (error) {
      console.error('Error deleting verification codes:', error);
      // Don't throw - this is a cleanup operation
    }
  },

  // Resend verification code with improved error handling
  async resendVerificationCode(userId: string, email: string): Promise<{ success: boolean; code?: string; message?: string }> {
    try {
      // Check if there's a recent valid code
      const hasPending = await this.hasPendingVerification(userId);
      
      if (hasPending) {
        // Get the existing pending code
        const q = query(
          verificationCodesCollection,
          where('userId', '==', userId),
          where('verified', '==', false)
        );
        
        const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
        for (const doc of querySnapshot.docs) {
          const data = doc.data();
          const expiresAt = data.expiresAt.toDate();
          if (expiresAt > new Date()) {
            // Resend the existing valid code
            await this.sendVerificationEmail(email, data.code);
            return { 
              success: true, 
              code: data.code,
              message: 'Verification code resent successfully.' 
            };
          }
        }
      }
      
      // Create and send new verification code
      const verificationCode = await this.createVerificationCode(userId, email);
      await this.sendVerificationEmail(email, verificationCode.code);
      
      return { 
        success: true, 
        code: verificationCode.code,
        message: 'New verification code sent successfully.' 
      };
      
    } catch (error: any) {
      console.error('Error resending verification code:', error);
      
      return { 
        success: false, 
        message: error.message || 'Failed to resend verification code. Please try again.' 
      };
    }
  },

  // Check if user has a pending verification
  async hasPendingVerification(userId: string): Promise<boolean> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('verified', '==', false)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      if (querySnapshot.empty) {
        return false;
      }
      
      // Check if any code is not expired
      for (const doc of querySnapshot.docs) {
        const data = doc.data();
        const expiresAt = data.expiresAt.toDate();
        if (expiresAt > new Date()) {
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Error checking pending verification:', error);
      return false;
    }
  },

  // Get remaining time for a verification code
  async getCodeRemainingTime(userId: string): Promise<number> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('verified', '==', false)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      for (const doc of querySnapshot.docs) {
        const data = doc.data();
        const expiresAt = data.expiresAt.toDate();
        const remaining = expiresAt.getTime() - Date.now();
        
        if (remaining > 0) {
          return Math.floor(remaining / 1000); // Return in seconds
        }
      }
      
      return 0;
    } catch (error) {
      console.error('Error getting code remaining time:', error);
      return 0;
    }
  },
};