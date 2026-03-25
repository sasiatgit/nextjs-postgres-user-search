import { useState } from "react";
import { useRouter } from "next/router";

const initialForm = {
  username: "",
  email: "",
  phoneNumber: ""
};

const defaultValidationMessages = {
  username: "",
  email: "",
  phoneNumber: ""
};

export default function HomePage() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState(defaultValidationMessages);
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    const { name, value, validationMessage } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: validationMessage }));
  }

  function captureValidationMessage(event) {
    const { name, validationMessage } = event.target;
    setErrors((current) => ({ ...current, [name]: validationMessage }));
  }

  async function readResponsePayload(response) {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      return response.json();
    }

    const text = await response.text();
    return {
      error: text.startsWith("<!DOCTYPE")
        ? "The server returned an HTML error page instead of JSON. Restart `npm run dev` and try again."
        : text || "Unexpected server response."
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const formElement = event.currentTarget;
    const nextErrors = {};

    Array.from(formElement.elements).forEach((element) => {
      if (element.name) {
        nextErrors[element.name] = element.validationMessage;
      }
    });

    setErrors((current) => ({ ...current, ...nextErrors }));

    if (!formElement.checkValidity()) {
      formElement.reportValidity();
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await readResponsePayload(response);

      if (!response.ok) {
        throw new Error(data.error || "Unable to log in.");
      }

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("loggedInUser", JSON.stringify(data.user));
      }

      await router.push("/search");
    } catch (error) {
      setServerError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="card">
        <div className="hero">
          <p className="eyebrow">App to all your service</p>
          <h1>Login</h1>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate={false}>
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              name="username"
              placeholder="Aarav Sharma"
              required
              minLength={3}
              maxLength={120}
              pattern="[A-Za-z][A-Za-z\s]{1,118}[A-Za-z]"
              value={form.username}
              onChange={updateField}
              onInvalid={captureValidationMessage}
              onBlur={captureValidationMessage}
            />
            {errors.username ? <small className="error">{errors.username}</small> : null}
          </label>

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              placeholder="aarav.sharma@example.com"
              required
              value={form.email}
              onChange={updateField}
              onInvalid={captureValidationMessage}
              onBlur={captureValidationMessage}
            />
            {errors.email ? <small className="error">{errors.email}</small> : null}
          </label>

          <label className="field">
            <span>Phone Number</span>
            <input
              type="tel"
              name="phoneNumber"
              placeholder="9876543210"
              required
              inputMode="numeric"
              pattern="[0-9]{10}"
              minLength={10}
              maxLength={10}
              value={form.phoneNumber}
              onChange={updateField}
              onInvalid={captureValidationMessage}
              onBlur={captureValidationMessage}
            />
            {errors.phoneNumber ? <small className="error">{errors.phoneNumber}</small> : null}
          </label>

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Checking details..." : "Login"}
          </button>

          {serverError ? <p className="feedback error-block">{serverError}</p> : null}
        </form>

        <div className="helper-panel">
          <h3>Login behavior</h3>
          <p>Any valid username, email, and 10-digit phone number can log in now.</p>
          <p>New users are added to MySQL automatically with a default address.</p>
        </div>
      </section>
    </main>
  );
}
