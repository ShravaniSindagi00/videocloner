"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f9fafb",
    padding: "48px 24px",
  },
  headerWrapper: {
    width: "100%",
    maxWidth: 448,
    textAlign: "center",
  },
  logo: {
    margin: "0 auto",
    height: 64,
    width: 64,
    borderRadius: 16,
    backgroundColor: "#2563eb",
    color: "#fff",
    fontSize: 24,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 10px 15px rgba(0,0,0,0.1)",
  },
  title: {
    marginTop: 24,
    fontSize: 24,
    fontWeight: 700,
    color: "#111827",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: "#4b5563",
  },
  cardWrapper: {
    marginTop: 40,
    width: "100%",
    maxWidth: 480,
  },
  card: {
    backgroundColor: "#fff",
    padding: 24,
    borderRadius: 12,
    border: "1px solid #f3f4f6",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: 500,
    color: "#111827",
  },
  input: {
    marginTop: 8,
    width: "100%",
    padding: "20px 12px",
    borderRadius: 6,
    border: "1px solid #d1d5db",
    fontSize: 14,
    outline: "none",
  },
  button: {
    padding: "20px",
    borderRadius: 6,
    backgroundColor: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    border: "none",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  divider: {
    marginTop: 40,
    position: "relative",
    textAlign: "center",
  },
  dividerLine: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    borderTop: "1px solid #e5e7eb",
  },
  dividerText: {
    position: "relative",
    backgroundColor: "#fff",
    padding: "0 16px",
    fontSize: 14,
    fontWeight: 500,
    color: "#111827",
  },
  socialGrid: {
    marginTop: 24,
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
  },
  socialButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "10px",
    borderRadius: 6,
    backgroundColor: "#fff",
    border: "1px solid #d1d5db",
    fontWeight: 600,
    cursor: "pointer",
  },
  footerText: {
    marginTop: 40,
    textAlign: "center",
    fontSize: 14,
    color: "#6b7280",
  },
  link: {
    color: "#2563eb",
    fontWeight: 600,
    textDecoration: "none",
    marginLeft: 4,
  },
};

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      router.push("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.headerWrapper}>
        <div style={styles.logo}>
          <i className="fa-solid fa-video" />
        </div>

        <h2 style={styles.title}>Create a new account</h2>
        <p style={styles.subtitle}>
          Join us to start creating amazing content.
        </p>
      </div>

      <div style={styles.cardWrapper}>
        <div style={styles.card}>
          {error && (
            <div style={{ color: "#ef4444", marginBottom: 16, fontSize: 14, textAlign: "center" }}>
              {error}
            </div>
          )}
          <form style={styles.form} onSubmit={handleSubmit}>
            <div>
              <label style={styles.label}>Full Name</label>
              <input
                style={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={styles.label}>Email address</label>
              <input
                style={styles.input}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={styles.label}>Password</label>
              <input
                style={styles.input}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              style={{ ...styles.button, opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Sign Up"}
            </button>
          </form>

          <div style={styles.divider}>
            <div style={styles.dividerLine} />
            <span style={styles.dividerText}>Or register with</span>
          </div>

          {/* <div style={styles.socialGrid}>
            <button style={styles.socialButton}>
              <i className="fa-brands fa-google" style={{ color: "#ef4444" }} />
              Google
            </button>

            <button style={styles.socialButton}>
              <i className="fa-brands fa-github" />
              GitHub
            </button>
          </div> */}
        </div>

        <p style={styles.footerText}>
          Already a member?
          <Link href="/sign-in" style={styles.link}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}