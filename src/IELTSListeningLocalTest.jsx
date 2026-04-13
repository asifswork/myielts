import { useEffect, useMemo, useRef, useState } from "react";

const TOTAL_TEST_SECONDS = 40 * 60;

const SECTION_DESCRIPTIONS = {
  1: "A conversation between two people in an everyday social context",
  2: "A monologue in an everyday social context",
  3: "A conversation between up to four people in an educational or training context",
  4: "A monologue on an academic subject",
};

const QUESTION_TEMPLATES = {
  1: [
    {
      id: 1,
      type: "form",
      question:
        "Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
      fields: [
        { label: "Name", answer: 1 },
        { label: "Telephone", answer: 2 },
        { label: "Number of guests", answer: 3 },
        { label: "Date of function", answer: 4 },
      ],
    },
    {
      id: 5,
      type: "multiple",
      question: "What type of event is being organized?",
      options: ["Wedding", "Birthday party", "Conference", "Retirement party"],
      answer: 5,
    },
    {
      id: 6,
      type: "completion",
      question:
        "Complete the notes below. Write NO MORE THAN THREE WORDS for each answer.",
      sentences: [
        { text: "Special dietary requirements: __________", answer: 6 },
        { text: "Room preference: __________ with garden view", answer: 7 },
        { text: "Entertainment needed: __________ and DJ", answer: 8 },
        { text: "Budget per person: £__________", answer: 9 },
        { text: "Deposit amount: £__________", answer: 10 },
      ],
    },
  ],
  2: [
    {
      id: 11,
      type: "multiple",
      question: "Choose the correct letter, A, B, or C.",
      items: [
        {
          question: "The museum is closed on",
          options: ["Mondays", "Tuesdays", "Wednesdays"],
          answer: 11,
        },
        {
          question: "The exhibition features art from",
          options: ["15th century", "16th century", "17th century"],
          answer: 12,
        },
      ],
    },
    {
      id: 13,
      type: "matching",
      question: "Match each room with the correct description.",
      leftColumn: ["Room A", "Room B", "Room C", "Room D"],
      rightColumn: [
        "A - Contemporary sculptures",
        "B - Medieval paintings",
        "C - Photography exhibition",
        "D - Ancient artifacts",
        "E - Modern installations",
      ],
      answers: [13, 14, 15, 16],
    },
    {
      id: 17,
      type: "completion",
      question:
        "Complete the sentences below. Write NO MORE THAN TWO WORDS for each answer.",
      sentences: [
        { text: "Visitors can access free __________ throughout the museum", answer: 17 },
        { text: "The guided tour lasts approximately __________", answer: 18 },
        { text: "Children under __________ enter free", answer: 19 },
        { text: "The museum shop sells books and __________", answer: 20 },
      ],
    },
  ],
  3: [
    {
      id: 21,
      type: "multiple",
      question: "Choose TWO letters, A-E.",
      prompt: "Which TWO topics will be included in the presentation?",
      options: [
        "Climate change effects",
        "Renewable energy sources",
        "Government policies",
        "Transportation systems",
        "Agricultural practices",
      ],
      multiSelect: true,
      count: 2,
      answers: [21, 22],
    },
    {
      id: 23,
      type: "completion",
      question:
        "Complete the summary. Write NO MORE THAN TWO WORDS for each answer.",
      sentences: [
        { text: "The students need to submit their __________ by Friday", answer: 23 },
        {
          text: "The research must include at least __________ academic sources",
          answer: 24,
        },
        { text: "They will present their findings using __________", answer: 25 },
        { text: "Each presentation should last no more than __________", answer: 26 },
      ],
    },
    {
      id: 27,
      type: "matching",
      question: "Match each student with their research focus.",
      leftColumn: ["Sarah", "Michael", "Emma", "David"],
      rightColumn: [
        "A - Solar energy efficiency",
        "B - Wind turbine design",
        "C - Electric vehicle batteries",
        "D - Hydroelectric power",
        "E - Geothermal systems",
      ],
      answers: [27, 28, 29, 30],
    },
  ],
  4: [
    {
      id: 31,
      type: "completion",
      question:
        "Complete the notes below. Write NO MORE THAN THREE WORDS AND/OR A NUMBER for each answer.",
      sentences: [
        { text: "The study was conducted over a period of __________", answer: 31 },
        { text: "Participants were divided into __________ groups", answer: 32 },
        {
          text: "The main finding was that __________ improved significantly",
          answer: 33,
        },
        { text: "The control group showed __________ improvement", answer: 34 },
        { text: "Results were published in __________", answer: 35 },
      ],
    },
    {
      id: 36,
      type: "multiple",
      question: "Choose the correct letter, A, B, C, or D.",
      items: [
        {
          question: "The main purpose of the research was to",
          options: [
            "test a new theory",
            "replicate previous findings",
            "develop a new methodology",
            "challenge existing assumptions",
          ],
          answer: 36,
        },
        {
          question: "According to the speaker, the most significant limitation was",
          options: [
            "sample size",
            "time constraints",
            "funding issues",
            "data collection methods",
          ],
          answer: 37,
        },
      ],
    },
    {
      id: 38,
      type: "completion",
      question:
        "Complete the summary. Write NO MORE THAN TWO WORDS for each answer.",
      sentences: [
        { text: "Future research should focus on __________", answer: 38 },
        { text: "The findings have implications for __________", answer: 39 },
        {
          text: "The speaker recommends further investigation into __________",
          answer: 40,
        },
      ],
    },
  ],
};

const shell = {
  minHeight: "100vh",
  background: "#f9fafb",
  color: "#111827",
  fontFamily: '"Segoe UI", system-ui, sans-serif',
};

function icon(path) {
  return function Icon({ size = 20 }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {path}
      </svg>
    );
  };
}

const Play = icon(<polygon points="6 3 20 12 6 21 6 3" />);
const Pause = icon(
  <>
    <line x1="6" y1="4" x2="6" y2="20" />
    <line x1="18" y1="4" x2="18" y2="20" />
  </>,
);
const Volume2 = icon(
  <>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </>,
);
const ChevronLeft = icon(<polyline points="15 18 9 12 15 6" />);
const ChevronRight = icon(<polyline points="9 18 15 12 9 6" />);

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function groupTests(sections) {
  const grouped = new Map();

  sections.forEach((section) => {
    const testId = Number(section.testId);
    if (!grouped.has(testId)) {
      grouped.set(testId, []);
    }
    grouped.get(testId).push(section);
  });

  return [...grouped.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([testId, items]) => ({
      testId,
      sections: items
        .slice()
        .sort((a, b) => Number(a.taskPart) - Number(b.taskPart))
        .map((section) => ({
          id: Number(section.taskPart),
          datasetId: section.id,
          title: `Section ${section.taskPart}`,
          topicTitle: section.title,
          description:
            SECTION_DESCRIPTIONS[Number(section.taskPart)] || "IELTS listening section",
          audioUrl: section.audioLocalPath || `/audio/${section.audioFile}`,
          duration: 420,
          questions: QUESTION_TEMPLATES[Number(section.taskPart)] || [],
        })),
    }));
}

async function playAudio(audio) {
  await audio.play();
}

function cardStyle(background = "#ffffff") {
  return {
    background,
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    boxShadow: "0 4px 12px rgba(15, 23, 42, 0.05)",
  };
}

export default function IELTSListeningLocalTest() {
  const audioRef = useRef(null);
  const [rawSections, setRawSections] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState(null);
  const [currentSection, setCurrentSection] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [testStarted, setTestStarted] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(TOTAL_TEST_SECONDS);
  const [answers, setAnswers] = useState({});
  const [volume, setVolume] = useState(1);
  const [loadError, setLoadError] = useState("");
  const [autoplayPending, setAutoplayPending] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadSections() {
      try {
        const response = await fetch("/data/normalized_sections.json");
        if (!response.ok) {
          throw new Error(`Failed to load dataset (${response.status})`);
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Dataset payload is not an array");
        }

        if (!ignore) {
          setRawSections(data);
          setLoadError("");
        }
      } catch (error) {
        if (!ignore) {
          setLoadError(error instanceof Error ? error.message : "Dataset load failed");
        }
      }
    }

    loadSections();

    return () => {
      ignore = true;
    };
  }, []);

  const tests = useMemo(() => groupTests(rawSections), [rawSections]);

  useEffect(() => {
    if (!tests.length) {
      return;
    }

    setSelectedTestId((previous) => previous ?? tests[0].testId);
  }, [tests]);

  const activeTest = tests.find((test) => test.testId === selectedTestId) || tests[0] || null;
  const testSections = activeTest?.sections || [];
  const section = testSections[currentSection] || null;

  useEffect(() => {
    setCurrentSection(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setTestStarted(false);
    setTestCompleted(false);
    setTimeRemaining(TOTAL_TEST_SECONDS);
    setAnswers({});
    setAutoplayPending(false);
  }, [selectedTestId]);

  useEffect(() => {
    if (!testStarted || testCompleted) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTimeRemaining((previous) => {
        if (previous <= 1) {
          setTestCompleted(true);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [testStarted, testCompleted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return undefined;
    }

    const updateTime = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [section?.audioUrl]);

  useEffect(() => {
    if (!autoplayPending) {
      return;
    }

    const audio = audioRef.current;
    if (!audio || !section?.audioUrl) {
      return;
    }

    playAudio(audio)
      .then(() => {
        setIsPlaying(true);
        setLoadError("");
      })
      .catch((error) => {
        setLoadError(error instanceof Error ? error.message : "Audio playback failed");
        setIsPlaying(false);
      })
      .finally(() => {
        setAutoplayPending(false);
      });
  }, [autoplayPending, section?.audioUrl]);

  function pauseAndResetAudio() {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
  }

  async function togglePlayPause() {
    const audio = audioRef.current;
    if (!audio || !section?.audioUrl) {
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await playAudio(audio);
      setIsPlaying(true);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Audio playback failed");
      setIsPlaying(false);
    }
  }

  function handleVolumeChange(event) {
    const newVolume = parseFloat(event.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  }

  function handleAnswerChange(questionId, value) {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
  }

  function startTest() {
    setTestStarted(true);
    setAutoplayPending(true);
  }

  function nextSection() {
    if (currentSection < testSections.length - 1) {
      pauseAndResetAudio();
      setCurrentSection((previous) => previous + 1);
    }
  }

  function previousSection() {
    if (currentSection > 0) {
      pauseAndResetAudio();
      setCurrentSection((previous) => previous - 1);
    }
  }

  function submitTest() {
    setTestCompleted(true);
    pauseAndResetAudio();
  }

  function renderQuestion(question) {
    switch (question.type) {
      case "form":
        return (
          <div style={{ display: "grid", gap: 16 }}>
            <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
            <div style={{ ...cardStyle("#ffffff"), padding: 24 }}>
              {question.fields.map((field) => (
                <div
                  key={field.answer}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                    marginBottom: 14,
                    alignItems: "center",
                  }}
                >
                  <label style={{ fontWeight: 600 }}>{field.label}:</label>
                  <input
                    type="text"
                    value={answers[field.answer] || ""}
                    onChange={(event) => handleAnswerChange(field.answer, event.target.value)}
                    placeholder={`Answer ${field.answer}`}
                    style={{
                      border: "1px solid #d1d5db",
                      borderRadius: 8,
                      padding: "10px 12px",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        );

      case "multiple":
        if (question.items) {
          return (
            <div style={{ display: "grid", gap: 20 }}>
              <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
              {question.items.map((item) => (
                <div key={item.answer}>
                  <p style={{ marginTop: 0, marginBottom: 10 }}>{item.question}</p>
                  <div style={{ display: "grid", gap: 10 }}>
                    {item.options.map((option) => (
                      <label
                        key={option}
                        style={{ display: "flex", gap: 10, alignItems: "center" }}
                      >
                        <input
                          type="radio"
                          name={`question-${item.answer}`}
                          value={option}
                          checked={answers[item.answer] === option}
                          onChange={(event) =>
                            handleAnswerChange(item.answer, event.target.value)
                          }
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        }

        if (question.multiSelect) {
          return (
            <div style={{ display: "grid", gap: 16 }}>
              <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
              <p style={{ fontSize: 14, color: "#6b7280", margin: 0 }}>{question.prompt}</p>
              <div style={{ display: "grid", gap: 10 }}>
                {question.options.map((option) => {
                  const isChecked = question.answers.some((id) => answers[id] === option);
                  return (
                    <label
                      key={option}
                      style={{ display: "flex", gap: 10, alignItems: "center" }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(event) => {
                          const currentAnswers = question.answers
                            .map((id) => answers[id])
                            .filter(Boolean);

                          if (event.target.checked) {
                            if (currentAnswers.length >= question.count) {
                              return;
                            }
                            const emptySlot = question.answers.find((id) => !answers[id]);
                            if (emptySlot) {
                              handleAnswerChange(emptySlot, option);
                            }
                            return;
                          }

                          const filledSlot = question.answers.find((id) => answers[id] === option);
                          if (filledSlot) {
                            handleAnswerChange(filledSlot, "");
                          }
                        }}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <div style={{ display: "grid", gap: 16 }}>
            <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
            <div style={{ display: "grid", gap: 10 }}>
              {question.options.map((option) => (
                <label
                  key={option}
                  style={{ display: "flex", gap: 10, alignItems: "center" }}
                >
                  <input
                    type="radio"
                    name={`question-${question.answer}`}
                    value={option}
                    checked={answers[question.answer] === option}
                    onChange={(event) => handleAnswerChange(question.answer, event.target.value)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </div>
        );

      case "completion":
        return (
          <div style={{ display: "grid", gap: 16 }}>
            <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
            {question.sentences.map((sentence) => (
              <div
                key={sentence.answer}
                style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}
              >
                <span style={{ flex: 1, minWidth: 260 }}>{sentence.text}</span>
                <input
                  type="text"
                  value={answers[sentence.answer] || ""}
                  onChange={(event) =>
                    handleAnswerChange(sentence.answer, event.target.value)
                  }
                  placeholder={`${sentence.answer}`}
                  style={{
                    width: 192,
                    border: "1px solid #d1d5db",
                    borderRadius: 8,
                    padding: "10px 12px",
                  }}
                />
              </div>
            ))}
          </div>
        );

      case "matching":
        return (
          <div style={{ display: "grid", gap: 16 }}>
            <p style={{ fontWeight: 600, margin: 0 }}>{question.question}</p>
            <div style={{ display: "grid", gap: 12 }}>
              {question.leftColumn.map((item, index) => (
                <div
                  key={question.answers[index]}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{item}</span>
                  <select
                    value={answers[question.answers[index]] || ""}
                    onChange={(event) =>
                      handleAnswerChange(question.answers[index], event.target.value)
                    }
                    style={{
                      border: "1px solid #d1d5db",
                      borderRadius: 8,
                      padding: "10px 12px",
                    }}
                  >
                    <option value="">Select...</option>
                    {question.rightColumn.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  }

  if (!tests.length && !loadError) {
    return (
      <div style={{ ...shell, display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ ...cardStyle(), width: "100%", maxWidth: 760, padding: 32 }}>
          Loading listening test data...
        </div>
      </div>
    );
  }

  if (loadError && !tests.length) {
    return (
      <div style={{ ...shell, display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ ...cardStyle(), width: "100%", maxWidth: 760, padding: 32 }}>
          <h1 style={{ marginTop: 0 }}>Dataset load failed</h1>
          <p style={{ marginBottom: 0 }}>{loadError}</p>
        </div>
      </div>
    );
  }

  if (!activeTest || !section) {
    return null;
  }

  if (!testStarted) {
    return (
      <div
        style={{
          ...shell,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
      >
        <div style={{ ...cardStyle(), padding: 32, maxWidth: 860, width: "100%" }}>
          <h1 style={{ fontSize: 36, marginTop: 0, marginBottom: 24 }}>IELTS Listening Test</h1>

          <div
            style={{
              ...cardStyle("#eff6ff"),
              borderColor: "#bfdbfe",
              padding: 18,
              marginBottom: 18,
            }}
          >
            <p style={{ fontWeight: 600, marginTop: 0 }}>Instructions:</p>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
              <li>The test has 4 sections with 40 questions total.</li>
              <li>You will have 30 minutes for the listening.</li>
              <li>You will then have 10 minutes to transfer your answers.</li>
              <li>You will hear each section only once.</li>
              <li>Audio is loaded from your local MP3 files.</li>
            </ul>
          </div>

          <div
            style={{
              ...cardStyle("#fefce8"),
              borderColor: "#fde68a",
              padding: 18,
              marginBottom: 24,
            }}
          >
            <p style={{ fontWeight: 600, marginTop: 0 }}>Select Cambridge 20 test:</p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              {tests.map((test) => (
                <button
                  key={test.testId}
                  onClick={() => setSelectedTestId(test.testId)}
                  style={{
                    textAlign: "left",
                    padding: 14,
                    borderRadius: 10,
                    border:
                      test.testId === activeTest.testId
                        ? "2px solid #2563eb"
                        : "1px solid #d1d5db",
                    background:
                      test.testId === activeTest.testId ? "#dbeafe" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 700 }}>Test {test.testId}</div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
                    {test.sections.map((item) => item.datasetId).join(", ")}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ color: "#374151", lineHeight: 1.7, marginBottom: 24 }}>
            <div>
              <strong>Selected test:</strong> Cambridge 20 Test {activeTest.testId}
            </div>
            <div>
              <strong>Section 1 source title:</strong> {activeTest.sections[0]?.topicTitle}
            </div>
            <div>
              <strong>Audio file:</strong> <code>{activeTest.sections[0]?.audioUrl}</code>
            </div>
          </div>

          <button
            onClick={startTest}
            style={{
              width: "100%",
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: 10,
              padding: "14px 18px",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Start Test
          </button>
        </div>
      </div>
    );
  }

  if (testCompleted) {
    return (
      <div
        style={{
          ...shell,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
      >
        <div style={{ ...cardStyle(), padding: 32, maxWidth: 920, width: "100%" }}>
          <h1 style={{ fontSize: 36, marginTop: 0, marginBottom: 18 }}>Test Completed</h1>
          <p style={{ fontSize: 18, marginTop: 0 }}>Your test has been submitted.</p>

          <div style={{ ...cardStyle("#f9fafb"), padding: 16, marginBottom: 24 }}>
            <p style={{ fontWeight: 600, marginTop: 0 }}>Your Answers:</p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                gap: 10,
                fontSize: 14,
              }}
            >
              {Array.from({ length: 40 }, (_, index) => index + 1).map((num) => (
                <div key={num} style={{ display: "flex", gap: 8 }}>
                  <span style={{ fontWeight: 600 }}>{num}:</span>
                  <span style={{ color: "#4b5563" }}>{answers[num] || "-"}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              setCurrentSection(0);
              setIsPlaying(false);
              setCurrentTime(0);
              setTestStarted(false);
              setTestCompleted(false);
              setTimeRemaining(TOTAL_TEST_SECONDS);
              setAnswers({});
              setAutoplayPending(false);
            }}
            style={{
              width: "100%",
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: 10,
              padding: "14px 18px",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Start New Test
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={shell}>
      <div
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e5e7eb",
          padding: "16px 24px",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>IELTS Listening Test</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ fontSize: 14 }}>
              <span style={{ fontWeight: 600 }}>Section {currentSection + 1}</span> of 4
            </div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: timeRemaining < 300 ? "#dc2626" : "#111827",
              }}
            >
              {formatTime(timeRemaining)}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e5e7eb",
          padding: "16px 24px",
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <audio
            ref={audioRef}
            src={section.audioUrl}
            onLoadedMetadata={(event) => {
              event.target.volume = volume;
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <button
              onClick={togglePlayPause}
              disabled={!section.audioUrl}
              style={{
                background: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: 999,
                padding: 14,
                cursor: section.audioUrl ? "pointer" : "not-allowed",
                opacity: section.audioUrl ? 1 : 0.5,
              }}
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{section.title}</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>{section.description}</div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                Source audio title: {section.topicTitle}
              </div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                {formatTime(currentTime)} • <code>{section.audioUrl}</code>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Volume2 size={20} />
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={handleVolumeChange}
                style={{ width: 96 }}
              />
            </div>
          </div>

          {loadError ? (
            <div style={{ marginTop: 10, fontSize: 13, color: "#dc2626" }}>{loadError}</div>
          ) : null}
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: 24, paddingBottom: 110 }}>
        <div style={{ ...cardStyle(), padding: 24 }}>
          <div style={{ display: "grid", gap: 32 }}>
            {section.questions.map((question) => (
              <div
                key={question.id}
                style={{
                  paddingBottom: 24,
                  borderBottom: "1px solid #e5e7eb",
                }}
              >
                {renderQuestion(question)}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          background: "#ffffff",
          borderTop: "1px solid #e5e7eb",
          padding: "16px 24px",
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={previousSection}
            disabled={currentSection === 0}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              border: "1px solid #d1d5db",
              borderRadius: 8,
              background: "#ffffff",
              cursor: currentSection === 0 ? "not-allowed" : "pointer",
              opacity: currentSection === 0 ? 0.5 : 1,
            }}
          >
            <ChevronLeft size={20} />
            Previous Section
          </button>

          <div style={{ display: "flex", gap: 8 }}>
            {testSections.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  pauseAndResetAudio();
                  setCurrentSection(index);
                }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  border: "none",
                  background: index === currentSection ? "#2563eb" : "#e5e7eb",
                  color: index === currentSection ? "#ffffff" : "#111827",
                  cursor: "pointer",
                }}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {currentSection === testSections.length - 1 ? (
            <button
              onClick={submitTest}
              style={{
                padding: "10px 16px",
                border: "none",
                borderRadius: 8,
                background: "#16a34a",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              Submit Test
            </button>
          ) : (
            <button
              onClick={nextSection}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                border: "none",
                borderRadius: 8,
                background: "#2563eb",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              Next Section
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
