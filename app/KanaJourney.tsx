"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import {
  ALL_LESSONS,
  HIRAGANA,
  KANA_ROWS,
  Lesson,
  StudyCard,
  UNITS,
} from "@/lib/curriculum";

type View = "learn" | "practice" | "kana" | "progress" | "settings";
type PracticeMode = "cards" | "choice" | "type";

type ProgressState = {
  xp: number;
  todayXp: number;
  dayKey: string;
  streak: number;
  hearts: number;
  completed: string[];
  mastered: string[];
  scores: Record<string, number>;
  cardsReviewed: number;
  dailyGoal: number;
  showRomaji: boolean;
  sound: boolean;
  lastStudy?: string;
};

type LessonStep = {
  id: string;
  type: "teach" | "choice" | "type" | "arrange";
  card: StudyCard;
  prompt?: string;
  answer?: string;
  answers?: string[];
  options?: string[];
  tokens?: { id: string; value: string }[];
};

const STORAGE_KEY = "kana-journey-progress-v1";
const localDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const todayKey = () => localDateKey(new Date());

const DEFAULT_PROGRESS: ProgressState = {
  xp: 0,
  todayXp: 0,
  dayKey: todayKey(),
  streak: 0,
  hearts: 5,
  completed: [],
  mastered: [],
  scores: {},
  cardsReviewed: 0,
  dailyGoal: 30,
  showRomaji: true,
  sound: true,
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[.,!?。、！？，'’]/g, "")
    .replace(/\s+/g, " ");

const stableOptions = (answer: string, pool: string[], seed: number) => {
  const alternatives = Array.from(new Set(pool.filter((item) => item !== answer)));
  const picked = alternatives.slice(seed % Math.max(1, alternatives.length)).concat(alternatives).slice(0, 3);
  const options = [answer, ...picked];
  const position = seed % options.length;
  const [correct] = options.splice(0, 1);
  options.splice(position, 0, correct);
  return options;
};

const buildLessonSteps = (lesson: Lesson): LessonStep[] => {
  const allPeers = ALL_LESSONS.filter((item) => item.kind === lesson.kind).flatMap((item) => item.cards);
  const teaching = lesson.cards.map((card) => ({
    id: `teach-${card.id}`,
    type: "teach" as const,
    card,
  }));

  const choices = lesson.cards.map((card, index) => {
    const kanaLesson = lesson.kind === "kana";
    const answer = kanaLesson ? card.jp : card.en;
    const pool = allPeers.map((item) => (kanaLesson ? item.jp : item.en));
    return {
      id: `choice-${card.id}`,
      type: "choice" as const,
      card,
      prompt: kanaLesson
        ? `Which hiragana makes the “${card.romaji}” sound?`
        : `What does “${card.jp}” mean?`,
      answer,
      options: stableOptions(answer, pool, index + lesson.id.length),
    };
  });

  const arrangers = lesson.cards
    .filter((card) => card.tokens && card.tokens.length > 1)
    .slice(0, 2)
    .map((card, index) => ({
      id: `arrange-${card.id}`,
      type: "arrange" as const,
      card,
      prompt: `Build: “${card.en}”`,
      tokens: [...(card.tokens ?? [])]
        .map((value, tokenIndex) => ({ id: `${card.id}-${tokenIndex}`, value }))
        .sort((a, b) => ((a.id.length + index) % 3) - ((b.id.length + index) % 3) || b.id.localeCompare(a.id)),
    }));

  const typed = lesson.cards.slice(0, lesson.kind === "kana" ? 2 : 1).map((card) => {
    const answer = lesson.kind === "kana" ? card.romaji : card.en;
    const answers = lesson.kind === "kana"
      ? [card.romaji]
      : card.en.split(" / ").map((item) => item.replace(/\s*\([^)]*\)/g, ""));
    return {
      id: `type-${card.id}`,
      type: "type" as const,
      card,
      prompt: lesson.kind === "kana" ? `Type the sound for ${card.jp}` : `Type the English meaning of ${card.jp}`,
      answer,
      answers,
    };
  });

  return [...teaching, ...choices, ...arrangers, ...typed];
};

const lessonOrder = ALL_LESSONS.map((lesson) => lesson.id);

export default function KanaJourney() {
  const [view, setView] = useState<View>("learn");
  const [progress, setProgress] = useState<ProgressState>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [steps, setSteps] = useState<LessonStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [feedback, setFeedback] = useState<null | { correct: boolean; message: string }>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [assembled, setAssembled] = useState<{ id: string; value: string }[]>([]);
  const [lessonMistakes, setLessonMistakes] = useState(0);
  const [earnedLessonXp, setEarnedLessonXp] = useState(0);
  const [lessonDone, setLessonDone] = useState(false);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("cards");
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState<null | boolean>(null);
  const [practiceInput, setPracticeInput] = useState("");
  const [selectedKana, setSelectedKana] = useState<StudyCard>(HIRAGANA[0]);
  const [toast, setToast] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  /* Browser storage is an external system; hydrate it once after the client mounts. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = { ...DEFAULT_PROGRESS, ...JSON.parse(saved) } as ProgressState;
        if (parsed.dayKey !== todayKey()) {
          parsed.todayXp = 0;
          parsed.dayKey = todayKey();
          parsed.hearts = 5;
        }
        setProgress(parsed);
      }
    } catch {
      setProgress(DEFAULT_PROGRESS);
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentStep = steps[stepIndex];
  const completedCount = progress.completed.length;
  const coursePercent = Math.round((completedCount / ALL_LESSONS.length) * 100);
  const kanaMastered = useMemo(() => {
    const fromLessons = ALL_LESSONS.filter((lesson) => lesson.kind === "kana" && progress.completed.includes(lesson.id))
      .flatMap((lesson) => lesson.cards.map((card) => card.id));
    return new Set([...progress.mastered.filter((id) => id.startsWith("kana-")), ...fromLessons]).size;
  }, [progress.completed, progress.mastered]);

  const continueLesson = ALL_LESSONS.find((lesson) => !progress.completed.includes(lesson.id)) ?? ALL_LESSONS[0];
  const practiceDeck = useMemo(() => {
    const learnedLessonIds = new Set(progress.completed);
    const learned = ALL_LESSONS.filter((lesson) => learnedLessonIds.has(lesson.id)).flatMap((lesson) => lesson.cards);
    const base = learned.length >= 5 ? learned : [...HIRAGANA.slice(0, 10), ...ALL_LESSONS[1].cards];
    return Array.from(new Map(base.map((card) => [card.id, card])).values());
  }, [progress.completed]);
  const practiceCard = practiceDeck[practiceIndex % practiceDeck.length];

  const speak = (text: string) => {
    if (!progress.sound || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.8;
    window.speechSynthesis.speak(utterance);
  };

  const isUnlocked = (lessonId: string) => {
    const index = lessonOrder.indexOf(lessonId);
    return index === 0 || progress.completed.includes(lessonOrder[index - 1]) || progress.completed.includes(lessonId);
  };

  const startLesson = (lesson: Lesson) => {
    if (!isUnlocked(lesson.id)) return;
    setActiveLesson(lesson);
    setSteps(buildLessonSteps(lesson));
    setStepIndex(0);
    setFeedback(null);
    setTypedAnswer("");
    setAssembled([]);
    setLessonMistakes(0);
    setEarnedLessonXp(0);
    setLessonDone(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const markWrongForReview = (step: LessonStep) => {
    setLessonMistakes((value) => value + 1);
    setProgress((current) => ({ ...current, hearts: Math.max(0, current.hearts - 1) }));
    if (!step.id.includes("retry")) {
      setSteps((current) => [...current, { ...step, id: `${step.id}-retry` }]);
    }
  };

  const evaluate = (correct: boolean, step: LessonStep, answer: string) => {
    if (feedback) return;
    if (!correct) markWrongForReview(step);
    setFeedback({
      correct,
      message: correct ? "That’s it — your memory just got stronger." : `Correct answer: ${answer}`,
    });
    if (correct) speak(step.card.jp);
  };

  const chooseAnswer = (option: string) => {
    if (!currentStep || feedback) return;
    evaluate(option === currentStep.answer, currentStep, currentStep.answer ?? "");
  };

  const submitTyped = (event: FormEvent) => {
    event.preventDefault();
    if (!currentStep || !typedAnswer.trim() || feedback) return;
    const accepted = currentStep.answers ?? [currentStep.answer ?? ""];
    const correct = accepted.some((answer) => normalize(answer) === normalize(typedAnswer));
    evaluate(correct, currentStep, currentStep.answer ?? "");
  };

  const addToken = (token: { id: string; value: string }) => {
    if (feedback || assembled.some((item) => item.id === token.id)) return;
    setAssembled((current) => [...current, token]);
  };

  const checkArrangement = () => {
    if (!currentStep?.tokens || feedback || assembled.length !== currentStep.tokens.length) return;
    const target = currentStep.card.tokens ?? [];
    const correct = assembled.map((item) => item.value).join("|") === target.join("|");
    evaluate(correct, currentStep, currentStep.card.jp);
  };

  const finishLesson = () => {
    if (!activeLesson) return;
    const firstCompletion = !progress.completed.includes(activeLesson.id);
    const earnedXp = firstCompletion ? activeLesson.xp : Math.max(5, Math.round(activeLesson.xp / 3));
    setEarnedLessonXp(earnedXp);
    const now = new Date();
    const today = todayKey();
    const yesterday = localDateKey(new Date(now.getTime() - 86400000));
    setProgress((current) => {
      const nextStreak = current.lastStudy === today ? current.streak : current.lastStudy === yesterday ? current.streak + 1 : 1;
      return {
        ...current,
        xp: current.xp + earnedXp,
        todayXp: current.todayXp + earnedXp,
        streak: nextStreak,
        hearts: Math.min(5, current.hearts + 1),
        lastStudy: today,
        completed: firstCompletion ? [...current.completed, activeLesson.id] : current.completed,
        scores: { ...current.scores, [activeLesson.id]: Math.max(0, 100 - lessonMistakes * 8) },
      };
    });
    setLessonDone(true);
  };

  const advanceLesson = () => {
    if (stepIndex >= steps.length - 1) {
      finishLesson();
      return;
    }
    setStepIndex((value) => value + 1);
    setFeedback(null);
    setTypedAnswer("");
    setAssembled([]);
  };

  const closeLesson = () => {
    setActiveLesson(null);
    setLessonDone(false);
    setFeedback(null);
    setView("learn");
  };

  const rateCard = (rating: "again" | "hard" | "good" | "easy") => {
    const gains = { again: 0, hard: 1, good: 2, easy: 3 };
    setProgress((current) => ({
      ...current,
      xp: current.xp + gains[rating],
      todayXp: current.todayXp + gains[rating],
      cardsReviewed: current.cardsReviewed + 1,
      mastered: rating === "easy" && !current.mastered.includes(practiceCard.id)
        ? [...current.mastered, practiceCard.id]
        : current.mastered,
    }));
    setPracticeIndex((value) => value + (rating === "again" ? 0 : 1));
    setCardFlipped(false);
  };

  const nextPractice = () => {
    setPracticeIndex((value) => value + 1);
    setPracticeFeedback(null);
    setPracticeInput("");
  };

  const practiceChoices = stableOptions(
    practiceCard.en,
    practiceDeck.map((card) => card.en),
    practiceIndex + 3,
  );

  const exportProgress = () => {
    const file = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "kana-journey-progress.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("Progress exported");
  };

  const importProgress = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setProgress({ ...DEFAULT_PROGRESS, ...parsed, dayKey: todayKey() });
        setToast("Progress restored");
      } catch {
        setToast("That progress file could not be read");
      }
    };
    reader.readAsText(file);
  };

  if (!hydrated) {
    return <div className="loading-screen"><div className="ensō-loader">あ</div><p>Preparing your path…</p></div>;
  }

  if (activeLesson) {
    const lessonProgress = lessonDone ? 100 : Math.round(((stepIndex + 1) / Math.max(1, steps.length)) * 100);
    return (
      <main className="lesson-page">
        <header className="lesson-topbar">
          <button className="icon-button" onClick={closeLesson} aria-label="Exit lesson">×</button>
          <div className="lesson-progress" aria-label={`${lessonProgress}% complete`}><span style={{ width: `${lessonProgress}%` }} /></div>
          <div className="heart-count" aria-label={`${progress.hearts} hearts`}>♥ <strong>{progress.hearts}</strong></div>
        </header>

        {lessonDone ? (
          <section className="completion-card">
            <div className="completion-sun"><span>上手</span></div>
            <p className="kicker">Lesson complete</p>
            <h1>Beautiful work, James.</h1>
            <p>You completed <strong>{activeLesson.title}</strong>. The characters you missed were brought back once more before the finish.</p>
            <div className="completion-stats">
              <div><span>XP earned</span><strong>+{earnedLessonXp}</strong></div>
              <div><span>Accuracy</span><strong>{Math.max(0, 100 - lessonMistakes * 8)}%</strong></div>
              <div><span>Streak</span><strong>{progress.streak} day{progress.streak === 1 ? "" : "s"}</strong></div>
            </div>
            <button className="primary-button wide" onClick={closeLesson}>Continue the journey</button>
          </section>
        ) : currentStep ? (
          <section className="lesson-stage">
            <div className="lesson-label">{activeLesson.eyebrow} · {stepIndex + 1} of {steps.length}</div>
            {currentStep.type === "teach" && (
              <div className="teach-card">
                <p className="prompt">Meet this {activeLesson.kind === "kana" ? "sound" : "expression"}</p>
                <button className="sound-orb" onClick={() => speak(currentStep.card.jp)} aria-label={`Hear ${currentStep.card.jp}`}>
                  <span className="giant-kana">{currentStep.card.jp}</span>
                  <span className="sound-hint">♪ tap to hear</span>
                </button>
                <div className="teach-meaning">
                  <span className="romaji">{progress.showRomaji ? currentStep.card.romaji : "Romaji hidden"}</span>
                  <h2>{currentStep.card.en}</h2>
                  {currentStep.card.note && <p>{currentStep.card.note}</p>}
                </div>
                <button className="primary-button wide" onClick={advanceLesson}>Got it</button>
              </div>
            )}

            {currentStep.type === "choice" && (
              <div className="exercise-card">
                <p className="prompt">{currentStep.prompt}</p>
                {!activeLesson.kind.includes("kana") && <button className="question-audio" onClick={() => speak(currentStep.card.jp)}>♪ {currentStep.card.jp}</button>}
                <div className={`choice-grid ${activeLesson.kind === "kana" ? "kana-choices" : ""}`}>
                  {currentStep.options?.map((option, index) => (
                    <button key={option} className="answer-choice" onClick={() => chooseAnswer(option)} disabled={!!feedback}>
                      <span className="choice-key">{index + 1}</span>{option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStep.type === "type" && (
              <form className="exercise-card" onSubmit={submitTyped}>
                <p className="prompt">{currentStep.prompt}</p>
                <button type="button" className="type-kana" onClick={() => speak(currentStep.card.jp)}>{currentStep.card.jp}<small>♪ hear it</small></button>
                <label className="answer-field">
                  <span>Your answer</span>
                  <input autoFocus value={typedAnswer} onChange={(event) => setTypedAnswer(event.target.value)} placeholder="Type here…" disabled={!!feedback} />
                </label>
                {!feedback && <button className="primary-button wide" type="submit" disabled={!typedAnswer.trim()}>Check answer</button>}
              </form>
            )}

            {currentStep.type === "arrange" && (
              <div className="exercise-card">
                <p className="prompt">{currentStep.prompt}</p>
                <div className="sentence-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                  const id = event.dataTransfer.getData("text/plain");
                  const token = currentStep.tokens?.find((item) => item.id === id);
                  if (token) addToken(token);
                }}>
                  {assembled.length === 0 && <span>Drop or tap words here</span>}
                  {assembled.map((token) => <button key={token.id} onClick={() => !feedback && setAssembled((items) => items.filter((item) => item.id !== token.id))}>{token.value}</button>)}
                </div>
                <div className="token-bank">
                  {currentStep.tokens?.map((token) => (
                    <button key={token.id} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", token.id)} onClick={() => addToken(token)} disabled={assembled.some((item) => item.id === token.id)}>{token.value}</button>
                  ))}
                </div>
                {!feedback && <button className="primary-button wide" onClick={checkArrangement} disabled={assembled.length !== currentStep.tokens?.length}>Check sentence</button>}
              </div>
            )}

            {feedback && (
              <div className={`feedback-bar ${feedback.correct ? "correct" : "wrong"}`} role="status">
                <div><strong>{feedback.correct ? "Correct! よくできました" : "Let’s remember this one"}</strong><p>{feedback.message}</p></div>
                <button className="feedback-button" onClick={advanceLesson}>Continue</button>
              </div>
            )}
          </section>
        ) : null}
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={() => setView("learn")} aria-label="Kana Journey home">
          <span className="brand-mark">あ</span>
          <span><strong>Kana Journey</strong><small>かなの旅</small></span>
        </button>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {(["learn", "practice", "kana", "progress"] as View[]).map((item) => (
            <button key={item} className={view === item ? "active" : ""} onClick={() => setView(item)}>{item === "kana" ? "Kana chart" : item}</button>
          ))}
        </nav>
        <div className="header-stats">
          <span title="Study streak">火 <strong>{progress.streak}</strong></span>
          <span title="Experience points">星 <strong>{progress.xp}</strong></span>
          <button className="settings-button" onClick={() => setView("settings")} aria-label="Settings">⚙</button>
        </div>
      </header>

      <main className="main-content">
        {view === "learn" && (
          <>
            <section className="hero-section">
              <div className="hero-copy">
                <p className="kicker">Your Japanese path</p>
                <h1>Small steps.<br /><em>Real Japanese.</em></h1>
                <p>Learn a sound, use it in a word, then bring it into conversation. Your next five-minute win is waiting.</p>
                <div className="hero-actions">
                  <button className="primary-button" onClick={() => startLesson(continueLesson)}><span>▶</span> Start learning</button>
                  <button className="text-button" onClick={() => setView("practice")}>Quick practice →</button>
                </div>
              </div>
              <div className="hero-study-card">
                <div className="red-sun" />
                <div className="brush-word">学ぶ</div>
                <p>manabu · to learn</p>
                <div className="mini-progress"><span style={{ width: `${coursePercent}%` }} /></div>
                <small>{coursePercent}% of your first course</small>
              </div>
            </section>

            <section className="daily-strip" aria-label="Daily progress">
              <div><span className="stat-icon vermillion">火</span><p><small>Current streak</small><strong>{progress.streak || 0} day{progress.streak === 1 ? "" : "s"}</strong></p></div>
              <div><span className="stat-icon matcha">あ</span><p><small>Kana learned</small><strong>{Math.min(46, kanaMastered)} / 46</strong></p></div>
              <div className="goal-stat"><p><small>Today’s goal</small><strong>{progress.todayXp} / {progress.dailyGoal} XP</strong></p><div className="goal-ring" style={{ "--goal": `${Math.min(100, (progress.todayXp / progress.dailyGoal) * 100) * 3.6}deg` } as CSSProperties}><span>{Math.min(100, Math.round((progress.todayXp / progress.dailyGoal) * 100))}%</span></div></div>
            </section>

            <section className="path-section">
              <div className="section-heading">
                <div><p className="kicker">Start learning</p><h2>Your guided journey</h2></div>
                <p>Lessons alternate between reading, useful words, and real-life phrases so every sound has a purpose.</p>
              </div>
              <div className="learning-path">
                {UNITS.map((unit) => (
                  <article className={`unit-block ${unit.accent}`} key={unit.id}>
                    <header className="unit-header">
                      <span className="unit-number">{unit.number}</span>
                      <div><small>Unit {UNITS.indexOf(unit) + 1}</small><h3>{unit.title}</h3><p>{unit.description}</p></div>
                    </header>
                    <div className="lesson-list">
                      {unit.lessons.map((lesson, lessonIndex) => {
                        const complete = progress.completed.includes(lesson.id);
                        const unlocked = isUnlocked(lesson.id);
                        return (
                          <button className={`lesson-node ${complete ? "complete" : ""} ${!unlocked ? "locked" : ""}`} key={lesson.id} onClick={() => startLesson(lesson)} disabled={!unlocked}>
                            <span className="node-orb">{complete ? "✓" : !unlocked ? "鍵" : lesson.kind === "kana" ? "あ" : lesson.kind === "words" ? "言" : "話"}</span>
                            <span className="node-copy"><small>{lesson.eyebrow}</small><strong>{lesson.title}</strong><em>{lesson.description}</em></span>
                            <span className="node-meta">{complete ? `${progress.scores[lesson.id] ?? 100}%` : `${lesson.xp} XP`}<b>→</b></span>
                            {lessonIndex < unit.lessons.length - 1 && <i className="path-line" />}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {view === "practice" && (
          <section className="inner-page">
            <div className="page-intro"><p className="kicker">Memory dojo</p><h1>Practice what you know.</h1><p>Short, repeated recall sessions turn recognition into fluent reading.</p></div>
            <div className="mode-tabs" role="tablist">
              <button className={practiceMode === "cards" ? "active" : ""} onClick={() => { setPracticeMode("cards"); setPracticeFeedback(null); }}>Flashcards</button>
              <button className={practiceMode === "choice" ? "active" : ""} onClick={() => { setPracticeMode("choice"); setPracticeFeedback(null); }}>Choose</button>
              <button className={practiceMode === "type" ? "active" : ""} onClick={() => { setPracticeMode("type"); setPracticeFeedback(null); }}>Type</button>
            </div>
            <div className="practice-layout">
              <div className="practice-main">
                {practiceMode === "cards" && (
                  <>
                    <button className={`flashcard ${cardFlipped ? "flipped" : ""}`} onClick={() => { setCardFlipped((value) => !value); if (!cardFlipped) speak(practiceCard.jp); }}>
                      {!cardFlipped ? <><small>Tap to reveal</small><strong>{practiceCard.jp}</strong>{progress.showRomaji && <span>{practiceCard.romaji}</span>}</> : <><small>Meaning</small><strong className="meaning">{practiceCard.en}</strong><span>{practiceCard.note ?? practiceCard.romaji}</span></>}
                    </button>
                    {cardFlipped && <div className="rating-row"><button onClick={() => rateCard("again")}>Again<small>repeat</small></button><button onClick={() => rateCard("hard")}>Hard<small>+1 XP</small></button><button onClick={() => rateCard("good")}>Good<small>+2 XP</small></button><button onClick={() => rateCard("easy")}>Easy<small>mastered</small></button></div>}
                  </>
                )}
                {practiceMode === "choice" && (
                  <div className="practice-quiz">
                    <small>Choose the meaning</small><button className="practice-symbol" onClick={() => speak(practiceCard.jp)}>{practiceCard.jp}<span>♪</span></button>
                    <div className="choice-grid">{practiceChoices.map((choice) => <button key={choice} disabled={practiceFeedback !== null} onClick={() => setPracticeFeedback(choice === practiceCard.en)} className="answer-choice">{choice}</button>)}</div>
                    {practiceFeedback !== null && <div className={`inline-result ${practiceFeedback ? "correct" : "wrong"}`}><strong>{practiceFeedback ? "Correct!" : `Answer: ${practiceCard.en}`}</strong><button onClick={nextPractice}>Next →</button></div>}
                  </div>
                )}
                {practiceMode === "type" && (
                  <form className="practice-quiz" onSubmit={(event) => { event.preventDefault(); if (practiceInput.trim()) setPracticeFeedback(normalize(practiceInput) === normalize(practiceCard.romaji)); }}>
                    <small>Type the romaji</small><button type="button" className="practice-symbol" onClick={() => speak(practiceCard.jp)}>{practiceCard.jp}<span>♪</span></button>
                    <input className="practice-input" value={practiceInput} onChange={(event) => setPracticeInput(event.target.value)} placeholder="Type the sound…" disabled={practiceFeedback !== null} />
                    {practiceFeedback === null ? <button className="primary-button wide" disabled={!practiceInput.trim()}>Check</button> : <div className={`inline-result ${practiceFeedback ? "correct" : "wrong"}`}><strong>{practiceFeedback ? "Correct!" : `Answer: ${practiceCard.romaji}`}</strong><button type="button" onClick={nextPractice}>Next →</button></div>}
                  </form>
                )}
              </div>
              <aside className="practice-sidebar"><p className="kicker">Session</p><h3>{practiceDeck.length} cards ready</h3><p>Your deck grows as you finish lessons. Choose “Again” to keep a card close; choose “Easy” to mark it mastered.</p><div className="sidebar-stat"><span>Cards reviewed</span><strong>{progress.cardsReviewed}</strong></div><div className="sidebar-stat"><span>Mastered</span><strong>{progress.mastered.length}</strong></div></aside>
            </div>
          </section>
        )}

        {view === "kana" && (
          <section className="inner-page">
            <div className="page-intro"><p className="kicker">The 46 basics</p><h1>Your hiragana map.</h1><p>Select any character to see its sound and a memory word.</p></div>
            <div className="kana-layout">
              <div className="kana-table"><div className="kana-table-head"><span>Row</span>{["a", "i", "u", "e", "o"].map((vowel) => <span key={vowel}>{vowel}</span>)}</div>{KANA_ROWS.map((row) => <div className="kana-row" key={row.label}><strong>{row.label}</strong>{row.values.map((symbol, index) => symbol ? <button key={`${row.label}-${symbol}`} onClick={() => setSelectedKana(HIRAGANA.find((card) => card.jp === symbol) ?? HIRAGANA[0])} className={selectedKana.jp === symbol ? "selected" : ""}><span>{symbol}</span><small>{HIRAGANA.find((card) => card.jp === symbol)?.romaji}</small></button> : <i key={`${row.label}-${index}`} />)}</div>)}</div>
              <aside className="kana-detail"><div className="detail-sun"><strong>{selectedKana.jp}</strong></div><button onClick={() => speak(selectedKana.jp)}>♪ Hear {selectedKana.romaji}</button><h2>{selectedKana.romaji}</h2><p>{selectedKana.note?.split(" • ")[0]}</p><div><small>Memory word</small><strong>{selectedKana.note?.split(" • ")[1]}</strong></div></aside>
            </div>
          </section>
        )}

        {view === "progress" && (
          <section className="inner-page">
            <div className="page-intro"><p className="kicker">Your progress</p><h1>Consistency becomes fluency.</h1><p>Every completed lesson and honest mistake is part of the journey.</p></div>
            <div className="progress-overview">
              <div className="progress-main-card"><div className="course-ring" style={{ "--course": `${coursePercent * 3.6}deg` } as CSSProperties}><span><strong>{coursePercent}%</strong>course complete</span></div><div><small>Foundations course</small><h2>{completedCount} of {ALL_LESSONS.length} lessons</h2><p>{continueLesson.title} is your next stop.</p><button className="primary-button" onClick={() => startLesson(continueLesson)}>Keep learning</button></div></div>
              <div className="metric-card"><span>火</span><small>Current streak</small><strong>{progress.streak}</strong><p>days in a row</p></div>
              <div className="metric-card"><span>星</span><small>Total XP</small><strong>{progress.xp}</strong><p>earned by recall</p></div>
              <div className="metric-card"><span>あ</span><small>Kana learned</small><strong>{Math.min(46, kanaMastered)}</strong><p>of 46 basics</p></div>
            </div>
            <div className="unit-progress-list"><h2>Unit mastery</h2>{UNITS.map((unit) => { const done = unit.lessons.filter((lesson) => progress.completed.includes(lesson.id)).length; const percent = Math.round((done / unit.lessons.length) * 100); return <div className="unit-progress-row" key={unit.id}><span className={`unit-number ${unit.accent}`}>{unit.number}</span><div><strong>{unit.title}</strong><small>{done} / {unit.lessons.length} lessons</small><div className="bar"><span style={{ width: `${percent}%` }} /></div></div><b>{percent}%</b></div>; })}</div>
          </section>
        )}

        {view === "settings" && (
          <section className="inner-page settings-page">
            <div className="page-intro"><p className="kicker">Settings</p><h1>Make the journey yours.</h1><p>Your progress is saved automatically in this browser on this device.</p></div>
            <div className="settings-grid">
              <div className="settings-card"><h2>Study preferences</h2><label className="setting-row"><span><strong>Show romaji</strong><small>Display Latin-letter pronunciation hints</small></span><input type="checkbox" checked={progress.showRomaji} onChange={(event) => setProgress((current) => ({ ...current, showRomaji: event.target.checked }))} /></label><label className="setting-row"><span><strong>Japanese audio</strong><small>Use your browser’s Japanese voice when available</small></span><input type="checkbox" checked={progress.sound} onChange={(event) => setProgress((current) => ({ ...current, sound: event.target.checked }))} /></label></div>
              <div className="settings-card"><h2>Daily goal</h2><p>Choose a pace that feels easy to return to.</p><div className="goal-options">{[10, 20, 30, 50].map((goal) => <button className={progress.dailyGoal === goal ? "active" : ""} key={goal} onClick={() => setProgress((current) => ({ ...current, dailyGoal: goal }))}><strong>{goal} XP</strong><small>{goal === 10 ? "Casual" : goal === 20 ? "Regular" : goal === 30 ? "Focused" : "Intense"}</small></button>)}</div></div>
              <div className="settings-card"><h2>Keep your progress</h2><p>Export a backup before clearing browser data, or move your progress to another device.</p><div className="settings-actions"><button onClick={exportProgress}>Export progress</button><button onClick={() => importRef.current?.click()}>Import progress</button><input ref={importRef} hidden type="file" accept="application/json" onChange={(event) => importProgress(event.target.files?.[0])} /></div></div>
              <div className="settings-card danger-card"><h2>Fresh start</h2><p>Reset lessons, XP, streak, and practice history. Your preferences will remain.</p><button onClick={() => { if (window.confirm("Reset all Kana Journey progress? This cannot be undone.")) { setProgress((current) => ({ ...DEFAULT_PROGRESS, dailyGoal: current.dailyGoal, showRomaji: current.showRomaji, sound: current.sound })); setToast("Your study path was reset"); } }}>Reset study progress</button></div>
            </div>
          </section>
        )}
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {(["learn", "practice", "kana", "progress", "settings"] as View[]).map((item) => <button key={item} className={view === item ? "active" : ""} onClick={() => setView(item)}><span>{item === "learn" ? "旅" : item === "practice" ? "習" : item === "kana" ? "あ" : item === "progress" ? "星" : "⚙"}</span>{item === "kana" ? "Kana" : item}</button>)}
      </nav>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
