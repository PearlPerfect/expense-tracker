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
  QuerySnapshot
} from 'firebase/firestore';
import { db } from './config';
import { httpsCallable } from 'firebase/functions';
import { functions } from './config';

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
      await this.deleteUserVerificationCodes(userId);
      
      const code = this.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
      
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
      const sendVerificationEmail = httpsCallable(functions, 'sendVerificationEmail');
      await sendVerificationEmail({ email, code });
      
      console.log('Verification email sent via cloud function');
    } catch (error: any) {
      console.error('Error sending verification email via cloud function:', error);
      
      if (process.env.NODE_ENV === 'development' || __DEV__) {
        console.log(`Development mode - Verification code for ${email}: ${code}`);
        if (typeof window !== 'undefined') {
          alert(`Verification code sent to ${email}: ${code}\n\n(Development mode - In production, this would be sent via email)`);
        }
      } else {
        throw new Error('Failed to send verification email. Please try again.');
      }
    }
  },

  // Verify the code
  async verifyCode(userId: string, code: string): Promise<boolean> {
    try {
      const q = query(
        verificationCodesCollection,
        where('userId', '==', userId),
        where('code', '==', code)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      if (querySnapshot.empty) {
        return false;
      }
      
      const verificationDoc = querySnapshot.docs[0];
      const data = verificationDoc.data();
      
      // Check if code is expired
      const expiresAt = data.expiresAt.toDate();
      if (expiresAt < new Date()) {
        await deleteDoc(verificationDoc.ref);
        return false;
      }
      
      // Mark as verified
      await updateDoc(verificationDoc.ref, {
        verified: true,
      });
      
      return true;
    } catch (error) {
      console.error('Error verifying code:', error);
      return false;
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
        where('userId', '==', userId)
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    } catch (error) {
      console.error('Error deleting verification codes:', error);
      throw error;
    }
  },

  // Resend verification code
  async resendVerificationCode(userId: string, email: string): Promise<string> {
    try {
      await this.deleteUserVerificationCodes(userId);
      const verificationCode = await this.createVerificationCode(userId, email);
      await this.sendVerificationEmail(email, verificationCode.code);
      return verificationCode.code;
    } catch (error) {
      console.error('Error resending verification code:', error);
      throw error;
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
};