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
      // Rate limiting check - maximum 5 codes per hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const rateLimitQuery = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('createdAt', '>=', Timestamp.fromDate(oneHourAgo))
      );
      
      try {
        const rateLimitSnapshot = await getCountFromServer(rateLimitQuery);
        if (rateLimitSnapshot.data().count >= 5) {
          throw new Error('Too many verification attempts. Please try again in an hour.');
        }
      } catch (error: any) {
        // If aggregate query fails due to permissions, continue with manual count
        console.warn('Aggregate query failed, using manual count:', error);
        const snapshot = await getDocs(rateLimitQuery);
        if (snapshot.size >= 5) {
          throw new Error('Too many verification attempts. Please try again in an hour.');
        }
      }
      
      // Delete old unverified codes for this user
      await this.deleteUserVerificationCodes(userId);
      
      const code = this.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
      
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
    } catch (error: any) {
      console.error('Error creating verification code:', error);
      
      // Provide more specific error messages
      if (error.code === 'permission-denied') {
        throw new Error('Unable to create verification code. Please try again or contact support.');
      }
      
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
      
      const errorMessage = error.text || error.message || 'Failed to send email';
      
      // For production, log but don't crash
      if (process.env.NODE_ENV === 'production') {
        console.error('Email sending failed:', {
          email,
          error: errorMessage,
          timestamp: new Date().toISOString()
        });
      } else {
        // In development, show the code
        console.log(`Development mode - Verification code for ${email}: ${code}`);
        if (typeof window !== 'undefined' && typeof alert !== 'undefined') {
          alert(`Verification Code: ${code}\n\n(Email service error: ${errorMessage})`);
        }
      }
    }
  },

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
      
    } catch (error: any) {
      console.error('Error verifying code:', error);
      
      if (error.code === 'permission-denied') {
        return { 
          success: false, 
          message: 'Unable to verify code. Please try again or contact support.' 
        };
      }
      
      return { 
        success: false, 
        message: 'An error occurred while verifying your code. Please try again.' 
      };
    }
  },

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

  async deleteUserVerificationCodes(userId: string): Promise<void> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('verified', '==', false)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    } catch (error) {
      console.error('Error deleting verification codes:', error);
    }
  },

  async resendVerificationCode(userId: string, email: string): Promise<{ success: boolean; code?: string; message?: string }> {
try {
// Check if there's a recent valid code
const hasPending = await this.hasPendingVerification(userId);
  if (hasPending) {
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
      return Math.floor(remaining / 1000);
    }
  }
  
  return 0;
} catch (error) {
  console.error('Error getting code remaining time:', error);
  return 0;
}
},
};