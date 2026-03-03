"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./signin.module.css";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Existing users go directly to dashboard
      router.push("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.sky} aria-hidden="true"></div>
      <div className={styles.arcLines} aria-hidden="true"></div>
      <div className={styles.cloudsNear} aria-hidden="true"></div>
      <div className={styles.cloudsFar} aria-hidden="true"></div>

      <div className={styles.card}>
        <div className={styles.header}>
          <Image
            src="/logos/1x/Asset 2.png"
            alt="App logo"
            className={styles.logoWordmark}
            width={176}
            height={34}
            priority
          />
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.subtitle}>Sign in to continue to your dashboard</p>
        </div>

        {error && (
          <div className={styles.error}>
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div>
            <label className={styles.label}>Email address</label>
            <div className={styles.inputWrap}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className={styles.input}
              />
              <i className={`fa-solid fa-envelope ${styles.leftIcon}`}></i>
            </div>
          </div>

          <div>
            <div className={styles.labelRow}>
              <label className={styles.label}>Password</label>
              <a href="/forgot-password" className={styles.inlineLink}>
                Forgot password?
              </a>
            </div>
            <div className={styles.inputWrap}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className={styles.input}
              />
              <i className={`fa-solid fa-lock ${styles.leftIcon}`}></i>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.eyeButton}
              >
                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={styles.submit}
          >
            <span className={styles.submitLabel}>
              {loading ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <i className="fa-solid fa-arrow-right"></i>
                </>
              )}
            </span>
          </button>
        </form>

        <p className={styles.registerText}>
          Don&apos;t have an account?{" "}
          <Link href="/register" className={styles.inlineLink}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
