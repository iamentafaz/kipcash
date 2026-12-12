import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { colors, styles } from '../lib/theme';
import { Field } from './Field';

export function AuthScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setMessage('');
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!supabase) {
      setError('Add the mobile Supabase URL and publishable key to apps/mobile/.env.');
      return;
    }
    if (!normalizedEmail || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    if (isSignUp && name.trim().length < 2) {
      setError('Enter your name to create an account.');
      return;
    }

    setBusy(true);
    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { name: name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in here.');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'We could not complete that request. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar barStyle="light-content" />
        <ScrollView
          contentContainerStyle={styles.authContent}
          keyboardShouldPersistTaps="handled"
        >
        <Image source={require('../../assets/images/icon.png')} style={styles.brandMarkImage} accessibilityLabel="KipCash wallet logo" />
        <Text style={styles.eyebrow}>CLARITY FOR EVERY RUPEE</Text>
        <Text style={styles.authTitle}>
          {isSignUp ? 'Make money feel simpler.' : 'Welcome back.'}
        </Text>
        <Text style={styles.authSubtitle}>
          Sign in to see your accounts and recent activity.
        </Text>

        <View style={styles.formCard}>
          {isSignUp && (
            <Field
              label="Name"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
            />
          )}
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />
          {!!error && <Text style={styles.errorText}>{error}</Text>}
          {!!message && <Text style={styles.successText}>{message}</Text>}
          <Pressable
            accessibilityRole="button"
            onPress={() => void submit()}
            disabled={busy}
            style={({ pressed }) => [
              styles.primaryButton,
              (pressed || busy) && styles.buttonPressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.card} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isSignUp ? 'Create account' : 'Sign in'}
              </Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setIsSignUp((value) => !value);
              setMessage('');
              setError('');
            }}
            style={styles.modeButton}
          >
            <Text style={styles.modeButtonText}>
              {isSignUp
                ? 'Already have an account? Sign in'
                : 'New to KipCash? Create an account'}
            </Text>
          </Pressable>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
