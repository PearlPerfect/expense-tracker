import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { auth } from '@/firebase/config';
import { colors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { verificationService } from '@/firebase/verificationService';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useAppDispatch } from '@/hooks/redux';
import { setEmailVerified } from '@/store/slices/settingsSlice';

export default function VerifyOtpScreen() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = params.email as string;
  const userId = params.userId as string;
  const dispatch = useAppDispatch();

  // Timer for resend OTP
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (timer > 0 && !canResend) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer, canResend]);

  // Check for existing valid code on mount
  useEffect(() => {
    const checkExistingCode = async () => {
      if (userId) {
        try {
          const remainingTime = await verificationService.getCodeRemainingTime(userId);
          if (remainingTime > 0) {
            setTimer(Math.min(remainingTime, 60));
            setCanResend(remainingTime <= 0);
          }
        } catch (error) {
          console.error('Error checking existing code:', error);
        }
      }
    };

    checkExistingCode();
  }, [userId]);

  // Focus first input on mount
  useEffect(() => {
    if (otpInputs.current[0]) {
      setTimeout(() => {
        otpInputs.current[0]?.focus();
      }, 100);
    }
  }, []);

  const handleOtpChange = (value: string, index: number) => {
    // Clear any previous errors
    setVerificationError(null);

    if (value.length > 1) {
      // Handle paste
      const pastedOtp = value.split('').slice(0, 6);
      const newOtp = [...otp];
      pastedOtp.forEach((char, i) => {
        if (i < 6) newOtp[i] = char;
      });
      setOtp(newOtp);
      
      // Focus last input
      const lastIndex = Math.min(5, pastedOtp.length - 1);
      if (otpInputs.current[lastIndex]) {
        otpInputs.current[lastIndex]?.focus();
      }
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      if (otpInputs.current[index + 1]) {
        otpInputs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      // Move to previous input on backspace
      if (otpInputs.current[index - 1]) {
        otpInputs.current[index - 1]?.focus();
      }
    }
  };

  const handleVerify = async () => {
    const otpCode = otp.join('');
    
    if (otpCode.length !== 6) {
      setVerificationError('Please enter the 6-digit verification code');
      return;
    }

    if (!userId) {
      Alert.alert('Error', 'User ID not found. Please try logging in again.');
      router.replace('/(auth)/login');
      return;
    }

    try {
      setLoading(true);
      setVerificationError(null);
      
      const result = await verificationService.verifyCode(userId, otpCode);
      
      if (result.success) {
        // Update Redux state
        dispatch(setEmailVerified(true));
        
        Alert.alert(
          'Email Verified Successfully!',
          'Your email has been verified. Redirecting to dashboard...',
          [
            {
              text: 'Continue',
              onPress: () => {
                router.replace('/(tabs)');
              }
            }
          ]
        );
        
        // Auto-redirect after 2 seconds
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 2000);
      } else {
        setVerificationError(result.message || 'Invalid verification code');
        // Clear OTP on invalid code
        setOtp(['', '', '', '', '', '']);
        if (otpInputs.current[0]) {
          otpInputs.current[0].focus();
        }
      }
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationError('Failed to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!userId || !email) {
      Alert.alert('Error', 'Unable to resend code. Please try logging in again.');
      return;
    }

    try {
      setResending(true);
      const result = await verificationService.resendVerificationCode(userId, email);
      
      if (result.success) {
        Alert.alert(
          'Code Sent',
          result.message || 'A new verification code has been sent to your email.',
          [{ text: 'OK' }]
        );
        
        // Reset timer
        setTimer(60);
        setCanResend(false);
        setOtp(['', '', '', '', '', '']);
        
        // Clear any errors
        setVerificationError(null);
        
        // Focus first input
        setTimeout(() => {
          if (otpInputs.current[0]) {
            otpInputs.current[0].focus();
          }
        }, 100);
      } else {
        Alert.alert('Error', result.message || 'Failed to resend verification code.');
      }
    } catch (error: any) {
      console.error('Resend error:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to resend verification code. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace('/(auth)/login');
    } catch (error) {
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const handleGoToLogin = () => {
    router.replace('/(auth)/login');
  };

  const handleGoToRegister = () => {
    router.replace('/(auth)/register');
  };

  const handleClearCode = () => {
    setOtp(['', '', '', '', '', '']);
    setVerificationError(null);
    if (otpInputs.current[0]) {
      otpInputs.current[0].focus();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="lock-closed" size={80} color={colors.primary} />
          <Text style={styles.title}>Verify Your Email</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to:
          </Text>
          <Text style={styles.email}>{email}</Text>
        </View>

        <View style={styles.otpContainer}>
          <Text style={styles.otpLabel}>Verification Code</Text>
          <View style={styles.otpInputs}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (otpInputs.current[index] = ref)}
                style={[
                  styles.otpInput,
                  verificationError && styles.otpInputError
                ]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="numeric"
                maxLength={index === 0 ? 6 : 1}
                selectTextOnFocus
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                editable={!loading}
              />
            ))}
          </View>
          
          {verificationError && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color={colors.error} />
              <Text style={styles.errorText}>{verificationError}</Text>
            </View>
          )}
          
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={handleClearCode}
          >
            <Ionicons name="backspace" size={16} color={colors.textSecondary} />
            <Text style={styles.clearButtonText}>Clear Code</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.verifyButton,
              (otp.join('').length !== 6 || loading) && styles.verifyButtonDisabled
            ]}
            onPress={handleVerify}
            disabled={otp.join('').length !== 6 || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="#fff" />
                <Text style={styles.verifyButtonText}>Verify Email</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            <Text style={styles.timerText}>
              {canResend ? 'Ready to resend?' : `Resend code in ${timer}s`}
            </Text>
            <TouchableOpacity
              style={[
                styles.resendButton,
                (!canResend || resending) && styles.resendButtonDisabled
              ]}
              onPress={handleResendCode}
              disabled={!canResend || resending}
            >
              {resending ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="refresh" size={16} color={colors.primary} />
                  <Text style={styles.resendButtonText}>Resend Code</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.navigationButtons}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleGoToLogin}
              disabled={loading || resending}
            >
              <Ionicons name="log-in" size={20} color={colors.primary} />
              <Text style={styles.loginButtonText}>Go to Login</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.registerButton}
              onPress={handleGoToRegister}
              disabled={loading || resending}
            >
              <Ionicons name="person-add" size={20} color={colors.primary} />
              <Text style={styles.registerButtonText}>Create New Account</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              disabled={loading || resending}
            >
              <Ionicons name="log-out" size={16} color={colors.textSecondary} />
              <Text style={styles.logoutButtonText}>Use Different Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>Didn't receive the code?</Text>
          <Text style={styles.instructionsText}>
            • Check your spam or junk folder
            {'\n'}• Make sure you entered the correct email
            {'\n'}• Wait for the timer to expire to resend
            {'\n'}• Contact support if the issue persists
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  email: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
  },
  otpContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  otpLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  otpInputs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 8,
  },
  otpInput: {
    width: 50,
    height: 60,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
  },
  otpInputError: {
    borderColor: colors.error,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '500',
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  clearButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  buttonContainer: {
    gap: 16,
    marginBottom: 30,
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 18,
    gap: 12,
  },
  verifyButtonDisabled: {
    opacity: 0.5,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resendContainer: {
    alignItems: 'center',
    gap: 8,
  },
  timerText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  resendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resendButtonDisabled: {
    opacity: 0.5,
  },
  resendButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  navigationButtons: {
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loginButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  registerButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  logoutButtonText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '500',
  },
  instructions: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});