import { useEffect, useRef, useState } from "react";
import Section from "../components/Section";
import { contactLinks } from "../data/contact";
import { HAZE } from "../palette";

// How long the Copy button says Copied.
const COPIED_MS = 2000;

const email = contactLinks.find(({ href }) => href.startsWith("mailto:"));
const elsewhere = contactLinks.filter((link) => link !== email);

/**
 * The email address, big, with a Copy button for anyone who'd rather not open
 * a mail app, and everywhere else in a line under it.
 */
export default function Contact({ isPhone }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email.value);
    } catch {
      // Clipboard blocked; the address is right there to select.
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <Section id="contact" title="Contact" isPhone={isPhone}>
      <p style={styles.line}>
        <a href={email.href} className="text-link" style={{ ...styles.email, ...(isPhone ? styles.emailPhone : {}) }}>
          {email.value}
        </a>
        <button type="button" className="plain" style={styles.copy} onClick={copy} aria-label="Copy email address">
          {copied ? "Copied" : "Copy"}
        </button>
      </p>
      <ul style={styles.elsewhere}>
        {elsewhere.map(({ label, href }) => (
          <li key={label}>
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-link">
              {label}
            </a>
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
    </Section>
  );
}

const styles = {
  line: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "6px 18px",
  },
  email: {
    fontSize: "1.7rem",
    fontWeight: 700,
    lineHeight: 1.3,
    letterSpacing: "-0.01em",
  },
  emailPhone: {
    fontSize: "clamp(1.05rem, 5.4vw, 1.5rem)",
  },
  copy: {
    fontSize: "0.95rem",
    color: HAZE,
  },
  elsewhere: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px 28px",
    listStyle: "none",
    margin: "24px 0 0",
    padding: 0,
    fontSize: "1.1rem",
  },
};
