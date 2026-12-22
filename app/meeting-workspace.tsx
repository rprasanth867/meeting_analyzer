"use client";

import { useState } from "react";
import Link from "next/link";
import type { ActionItem, Deadline, MeetingAnalysis } from "@/app/lib/meeting";

type IconName = "spark" | "plus" | "trash" | "calendar" | "check" | "arrow" | "clock";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    spark: (
      <>
        <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
        <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <>
        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function createId() {
  return crypto.randomUUID();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMeetingAnalysis(value: unknown): value is MeetingAnalysis {
  return (
    isRecord(value) &&
    typeof value.summary === "string" &&
    Array.isArray(value.keyPoints) &&
    value.keyPoints.every((point) => typeof point === "string") &&
    Array.isArray(value.actionItems) &&
    value.actionItems.every(
      (item) =>
        isRecord(item) &&
        typeof item.title === "string" &&
        typeof item.owner === "string",
    ) &&
    Array.isArray(value.deadlines) &&
    value.deadlines.every(
      (item) =>
        isRecord(item) &&
        typeof item.title === "string" &&
        typeof item.date === "string" &&
        typeof item.owner === "string",
    )
  );
}

export default function MeetingWorkspace() {
  const [transcript, setTranscript] = useState("");
  const [summary, setSummary] = useState("");
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [provider, setProvider] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newActionOwner, setNewActionOwner] = useState("");
  const [newDeadline, setNewDeadline] = useState("");
  const [newDeadlineDate, setNewDeadlineDate] = useState("");

  const completedCount = actionItems.filter((item) => item.completed).length;

  async function analyzeTranscript() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const payload: unknown = await response.json();

      if (!response.ok || !isRecord(payload) || !isMeetingAnalysis(payload.analysis)) {
        const message =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Analysis failed. Please try again.";
        const providerErrors =
          isRecord(payload) && Array.isArray(payload.providerErrors)
            ? payload.providerErrors.filter((reason): reason is string => typeof reason === "string")
            : [];
        if (providerErrors.length > 0) {
          throw new Error(`${message} ${providerErrors.join(" ")}`);
        }
        throw new Error(message);
      }

      const result = payload.analysis;
      setSummary(result.summary);
      setKeyPoints(result.keyPoints);
      setActionItems(
        result.actionItems.map((item) => ({
          ...item,
          id: createId(),
          completed: false,
        })),
      );
      setDeadlines(result.deadlines.map((deadline) => ({ ...deadline, id: createId() })));
      setProvider(typeof payload.provider === "string" ? payload.provider : "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function resetWorkspace() {
    setTranscript("");
    setSummary("");
    setKeyPoints([]);
    setActionItems([]);
    setDeadlines([]);
    setProvider("");
    setError("");
    setNewAction("");
    setNewActionOwner("");
    setNewDeadline("");
    setNewDeadlineDate("");
  }

  function updateAction(id: string, updates: Partial<ActionItem>) {
    setActionItems((items) =>
      items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }

  function updateDeadline(id: string, updates: Partial<Deadline>) {
    setDeadlines((items) =>
      items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }

  function addActionItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newAction.trim();
    if (!title) return;

    setActionItems((items) => [
      ...items,
      {
        id: createId(),
        title,
        owner: newActionOwner.trim(),
        completed: false,
      },
    ]);
    setNewAction("");
    setNewActionOwner("");
  }

  function addDeadline(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newDeadline.trim();
    if (!title) return;

    setDeadlines((items) => [
      ...items,
      {
        id: createId(),
        title,
        date: newDeadlineDate.trim(),
        owner: "",
      },
    ]);
    setNewDeadline("");
    setNewDeadlineDate("");
  }

  return (
    <main className="workspace">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Minute home">
          <span className="brand-mark"><Icon name="spark" size={20} /></span>
          <span>minute<span className="brand-period">.</span></span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>
        <button className="nav-item nav-item-active" type="button">
          <span className="nav-glyph">◫</span>
          <span>Meeting notes</span>
        </button>
        <div className="sidebar-tip">
          <span className="tip-icon"><Icon name="spark" size={17} /></span>
          <p>Good meetings don&apos;t end when the call does.</p>
          <span className="tip-caption">Make every next step count.</span>
        </div>
        <div className="sidebar-footer">
          <span className="avatar">M</span>
          <span className="profile-name">My workspace</span>
          <span className="profile-dot" aria-label="Personal workspace" />
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Meeting notes</strong></div>
          <div className="topbar-right">
            <span className="private-badge"><span /> Session only</span>
            <button className="button button-outline button-small" type="button" onClick={resetWorkspace}>
              <Icon name="plus" size={16} />
              New meeting
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR MEETING, MADE CLEAR</div>
              <h1>Good ideas deserve <span>a follow-through.</span></h1>
              <p className="welcome-copy">Turn a conversation into a clear summary and the next steps to move it forward.</p>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <span className="art-sun" />
              <span className="art-card art-card-back" />
              <span className="art-card art-card-front"><i /><i /><i /></span>
              <span className="art-star">✳</span>
            </div>
          </section>

          <section className="input-card">
            <div className="card-heading">
              <div className="heading-icon"><span>01</span></div>
              <div>
                <h2>Start with your transcript</h2>
                <p>Paste a conversation and let the useful bits find their way to the surface.</p>
              </div>
            </div>
            <label className="sr-only" htmlFor="transcript">Meeting transcript</label>
            <textarea
              id="transcript"
              className="transcript-input"
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder={"Paste your meeting transcript here...\n\nFor example: “Let’s have the launch page ready by Friday. Maya will share the first draft, and I’ll get feedback from the team by Monday.”"}
              maxLength={50_000}
            />
            <div className="input-footer">
              <span className="char-count">{transcript.length.toLocaleString()} / 50,000</span>
              <button
                className="button button-primary"
                type="button"
                onClick={analyzeTranscript}
                disabled={loading || !transcript.trim()}
              >
                {loading ? <span className="spinner" /> : <Icon name="spark" size={17} />}
                {loading ? "Finding the signal..." : "Analyze meeting"}
                {!loading && <Icon name="arrow" size={16} />}
              </button>
            </div>
            <div className="privacy-note">
              <span className="privacy-lock">⌑</span>
              This app doesn’t store your transcript or results. The configured AI provider receives the transcript; its data policy applies. Refreshing clears this session.
            </div>
            {error && <div className="error-message" role="alert">{error}</div>}
          </section>

          <section className="results-section" aria-live="polite">
            <div className="section-title-row">
              <div>
                <div className="eyebrow"><span className="eyebrow-line" /> THE TAKEAWAY</div>
                <h2>Your meeting, in focus</h2>
              </div>
              {provider && <div className="provider-label"><span className="provider-pulse" /> Powered by {provider}</div>}
            </div>

            {summary ? (
              <div className="summary-card">
                <div className="summary-mark"><Icon name="spark" size={19} /></div>
                <div className="summary-body">
                  <div className="summary-label">THE SHORT VERSION</div>
                  <p>{summary}</p>
                  {keyPoints.length > 0 && (
                    <div className="key-points">
                      <span className="key-points-label">Key points</span>
                      <ul>
                        {keyPoints.map((point, index) => <li key={`${point}-${index}`}>{point}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="empty-summary">
                <div className="empty-spark"><Icon name="spark" size={20} /></div>
                <div>
                  <strong>Your clear-headed recap goes here.</strong>
                  <p>Once you analyze a transcript, the main takeaways will show up here.</p>
                </div>
              </div>
            )}
          </section>

          <section className="lists-grid">
            <div className="list-card">
              <div className="list-heading">
                <div className="list-heading-icon action-heading-icon"><Icon name="check" size={17} /></div>
                <div className="list-heading-copy">
                  <h2>Action items</h2>
                  <p>Small steps, real momentum.</p>
                </div>
                <span className="count-pill">{completedCount}/{actionItems.length}</span>
              </div>

              {actionItems.length === 0 ? (
                <div className="list-empty">No action items yet. Add one below or analyze a transcript.</div>
              ) : (
                <div className="items-list">
                  {actionItems.map((item) => (
                    <div className={`action-row${item.completed ? " action-row-done" : ""}`} key={item.id}>
                      <button
                        className={`task-check${item.completed ? " task-checked" : ""}`}
                        type="button"
                        aria-label={item.completed ? "Mark as not done" : "Mark as done"}
                        onClick={() => updateAction(item.id, { completed: !item.completed })}
                      >
                        {item.completed && <Icon name="check" size={13} />}
                      </button>
                      <div className="row-fields">
                        <input
                          className="inline-input task-title"
                          aria-label="Action item"
                          value={item.title}
                          onChange={(event) => updateAction(item.id, { title: event.target.value })}
                        />
                        <input
                          className="inline-input task-owner"
                          aria-label="Owner"
                          placeholder="Add an owner"
                          value={item.owner}
                          onChange={(event) => updateAction(item.id, { owner: event.target.value })}
                        />
                      </div>
                      <button
                        className="icon-button delete-button"
                        type="button"
                        aria-label={`Delete ${item.title || "action item"}`}
                        onClick={() => setActionItems((items) => items.filter((task) => task.id !== item.id))}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form className="add-form" onSubmit={addActionItem}>
                <label className="sr-only" htmlFor="new-action">New action item</label>
                <input
                  id="new-action"
                  value={newAction}
                  onChange={(event) => setNewAction(event.target.value)}
                  placeholder="Add an action item..."
                />
                <label className="sr-only" htmlFor="new-action-owner">Action item owner</label>
                <input
                  id="new-action-owner"
                  className="owner-input"
                  value={newActionOwner}
                  onChange={(event) => setNewActionOwner(event.target.value)}
                  placeholder="Owner"
                />
                <button className="add-button" type="submit" aria-label="Add action item" disabled={!newAction.trim()}>
                  <Icon name="plus" size={17} />
                </button>
              </form>
            </div>

            <div className="list-card">
              <div className="list-heading">
                <div className="list-heading-icon deadline-heading-icon"><Icon name="calendar" size={17} /></div>
                <div className="list-heading-copy">
                  <h2>Deadlines</h2>
                  <p>Keep the important dates in sight.</p>
                </div>
                <span className="count-pill">{deadlines.length}</span>
              </div>

              {deadlines.length === 0 ? (
                <div className="list-empty">No dates called out yet. Add a deadline or analyze a transcript.</div>
              ) : (
                <div className="items-list deadline-list">
                  {deadlines.map((deadline) => (
                    <div className="deadline-row" key={deadline.id}>
                      <div className="deadline-date-icon"><Icon name="clock" size={15} /></div>
                      <div className="deadline-fields">
                        <input
                          className="inline-input deadline-title"
                          aria-label="Deadline"
                          value={deadline.title}
                          onChange={(event) => updateDeadline(deadline.id, { title: event.target.value })}
                        />
                        <div className="deadline-meta">
                          <label className="sr-only" htmlFor={`date-${deadline.id}`}>Deadline date</label>
                          <input
                            id={`date-${deadline.id}`}
                            className="inline-input deadline-date"
                            value={deadline.date}
                            onChange={(event) => updateDeadline(deadline.id, { date: event.target.value })}
                            placeholder="Add a date"
                          />
                          <label className="sr-only" htmlFor={`deadline-owner-${deadline.id}`}>Deadline owner</label>
                          <input
                            id={`deadline-owner-${deadline.id}`}
                            className="inline-input deadline-owner"
                            value={deadline.owner}
                            onChange={(event) => updateDeadline(deadline.id, { owner: event.target.value })}
                            placeholder="Add an owner"
                          />
                        </div>
                      </div>
                      <button
                        className="icon-button delete-button"
                        type="button"
                        aria-label={`Delete ${deadline.title || "deadline"}`}
                        onClick={() => setDeadlines((items) => items.filter((item) => item.id !== deadline.id))}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form className="add-form deadline-add-form" onSubmit={addDeadline}>
                <label className="sr-only" htmlFor="new-deadline">New deadline</label>
                <input
                  id="new-deadline"
                  value={newDeadline}
                  onChange={(event) => setNewDeadline(event.target.value)}
                  placeholder="Add a deadline..."
                />
                <label className="sr-only" htmlFor="new-deadline-date">Deadline date</label>
                <input
                  id="new-deadline-date"
                  className="owner-input"
                  value={newDeadlineDate}
                  onChange={(event) => setNewDeadlineDate(event.target.value)}
                  placeholder="When?"
                />
                <button className="add-button" type="submit" aria-label="Add deadline" disabled={!newDeadline.trim()}>
                  <Icon name="plus" size={17} />
                </button>
              </form>
            </div>
          </section>

          <footer className="page-footer">
            <span><span className="footer-dot" /> Your meeting stays yours.</span>
            <span>Made for the moments after “thanks, everyone.”</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
