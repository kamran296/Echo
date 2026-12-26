import colors from "@/constants/colors";
import { isClerkAPIResponseError, useSignIn, useSignUp } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CodeInput from "./components/code-input";
import Wordmark from "./components/wordmark";
import { messageFor } from "./lib/errors";

type Step = "email" | "name" | "code";

const field = "gap-1 rounded-button border border-line bg-card px-3.5 py-2.5";
const label = "text-[13px] text-muted";
const input = "min-h-6 p-0 text-base tracing-normal text-ink";

function isMissingAccount(error: unknown) {
  return (
    isClerkAPIResponseError(error) &&
    error.errors[0]?.code === "form_identifier_not_found"
  );
}

export default function SignIn() {
  const insets = useSafeAreaInsets(); //using so ntohing collides ith dynamic island or top
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailAddress = email.trim();
  // only a new email goes through the name step, so a name means we're signin up
  const isSignUp = firstName.trim() !== "";

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (error) {
      setError(messageFor(error) ?? null);
    }
    setBusy(false);
  };

  const sendCode = () => {
    run(async () => {
      if (!emailAddress) return;
      const { error: sendError } = await signIn.emailCode.sendCode({
        emailAddress,
      });

      if (isMissingAccount(sendError)) return setStep("name");
      if (sendError) throw sendError;
      setStep("code");
    });
  };
  const createAccount = () => {
    run(async () => {
      if (!firstName.trim() || !lastName.trim())
        throw new Error("Enter your first and last name.");

      const { error: createError } = await signUp.create({
        emailAddress,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      if (createError) throw createError;
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) throw sendError;
      setStep("code");
    });
  };
  const finishOptions = {
    navigate: () => router.replace("/"),
  };
  const verify = (value = code) => {
    if (value.length < 6 || busy) return;
    run(async () => {
      if (isSignUp) {
        const { error: verifyError } =
          await signUp.verifications.verifyEmailCode({ code: value });
        if (verifyError) throw verifyError;
        if (signUp.status != "complete") {
          throw new Error(
            "Sign-up needs more detials. Check the required fields in the clerk dashboard",
          );
        }
        await signUp.finalize(finishOptions);
      } else {
        const { error: verifyError } = await signIn.emailCode.verifyCode({
          code: value,
        });

        if (verifyError) throw verifyError;
        if (signIn.status !== "complete")
          throw new Error(
            "This account needs another sign-in we don't support yet.",
          );
        await signIn.finalize(finishOptions);
      }
    });
  };

  const StartOver = () => {
    setStep("email");
    setFirstName("");
    setLastName("");
    setCode("");
    setError(null);
  };

  const submit =
    step === "email" ? sendCode : step === "name" ? createAccount : verify;
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        className="flex-1 justify-center gap-4 px-7"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
      >
        <View className="mb-2 gap-3">
          <Wordmark height={35} color={colors.ink} />
          <Text className="text-[17px] text-muted">
            Your ideas, voiced in minutes.
          </Text>
        </View>
        {step === "email" && (
          <View className={field}>
            <Text className={label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="go"
              className={input}
            />
          </View>
        )}

        {/* Name step: a new email gives its first and last name here */}
        {step === "name" && (
          <>
            <View>
              <Text className="mb-0.5 text-xl font-bold text-ink">
                {" "}
                Create your account
              </Text>

              <Text className={label}>{emailAddress}</Text>
            </View>
            <View className="flex-row gap-2.5">
              <View className={`${field} flex-1`}>
                <Text className={label}> First Name</Text>
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                  autoComplete="given-name"
                  textContentType="givenName"
                  autoFocus
                  returnKeyType="next"
                  className={input}
                />
              </View>
              <View className={`${field} flex-1`}>
                <Text className={label}> Last Name</Text>
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                  autoComplete="given-name"
                  textContentType="givenName"
                  autoFocus
                  returnKeyType="next"
                  className={input}
                />
              </View>
            </View>
          </>
        )}
        {/* Code step: six boxes for the email otp codes */}
        {step === "code" && (
          <View className="gap-2.5">
            <Text className={label}>Code sent to {emailAddress}</Text>
            {/* six boxes here for otp */}
            <CodeInput
              value={code}
              onChangeText={setCode}
              onComplete={verify}
            />
          </View>
        )}

        {error && <Text className="text-sm text-danger">{error}</Text>}

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={submit}
          className="h-[52px] items-center justify-center rounded-button bg-button active:opacity-80"
        >
          <Text className="text-base font-bold text-on-button">Continue</Text>
        </Pressable>

        {step === "email" ? (
          <Text>We'll email you a 6-digit code</Text>
        ) : (
          <Pressable accessibilityRole="button" onPress={StartOver} hitSlop={8}>
            <Text className="text-center text-[15px] font-bold text-accent">
              {" "}
              Use a differnet email{" "}
            </Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
