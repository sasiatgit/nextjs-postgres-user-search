import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function SearchPage() {
  const router = useRouter();
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searchError, setSearchError] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const storedUser = window.sessionStorage.getItem("loggedInUser");
    if (!storedUser) {
      router.replace("/");
      return;
    }

    setLoggedInUser(JSON.parse(storedUser));
  }, [router]);

  useEffect(() => {
    if (!loggedInUser) {
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      setLoadingSearch(true);
      setSearchError("");

      try {
        const response = await fetch(`/api/search-users?query=${encodeURIComponent(search)}`, {
          signal: controller.signal
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to fetch users.");
        }

        setResults(data.users || []);
      } catch (error) {
        if (error.name !== "AbortError") {
          setSearchError(error.message);
        }
      } finally {
        setLoadingSearch(false);
      }
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [loggedInUser, search]);

  function handleLogout() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("loggedInUser");
    }

    router.push("/");
  }

  if (!loggedInUser) {
    return null;
  }

  return (
    <main className="page-shell">
      <section className="card">
        <div className="hero hero-row">
          <div>
            <p className="eyebrow">User Directory</p>
            <h1>Search Users</h1>
            <p className="hero-copy">
              Start typing a name to pull matching user details from PostgreSQL.
            </p>
          </div>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Back to login
          </button>
        </div>

        <div className="dashboard search-page-layout">
          <div className="success-panel">
            <p className="success-text">Logged in user</p>
            <h2>{loggedInUser.name}</h2>
            <p>{loggedInUser.email}</p>
            <p>{loggedInUser.phoneNumber}</p>
            <p>{loggedInUser.address}</p>
          </div>

          <div className="search-panel">
            <label className="field">
              <span>Search by name</span>
              <input
                type="search"
                placeholder="Type a user name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            {searchError ? <p className="feedback error-block">{searchError}</p> : null}
            {loadingSearch ? <p className="muted">Loading users...</p> : null}

            <div className="results">
              {results.length ? (
                results.map((user) => (
                  <article className="result-card" key={user.id}>
                    <h3>{user.name}</h3>
                    <p>{user.email}</p>
                    <p>{user.phoneNumber}</p>
                    <p>{user.address}</p>
                  </article>
                ))
              ) : (
                <p className="muted">No users found for this search.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
