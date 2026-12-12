import { expect, it } from "vitest";
import { activityTopic, chatMessage, chatTopicRequest, type Turn } from "./chat-message";

it("keeps the current page batch out of earlier and subsequent conversation text", () => {
  const first: Turn = { role: "user", content: "Explain", photos: ["original"], pageCount: 1 };
  expect(chatMessage([first], new Map())).toEqual({
    turns: [{ role: "user", content: "Explain" }], photos: { images: ["original"], consent: true },
  });
  const reply: Turn = { role: "assistant", content: "Try this." };
  const next: Turn = { role: "user", content: "What about this?", photos: ["new"], pageCount: 1 };
  const data = chatMessage([first, reply, next], new Map());
  expect(data.photos?.images).toEqual(["new"]);
  expect(JSON.stringify(data)).not.toContain("original");
  expect(chatMessage([first, reply, { role: "user", content: "Why?" }], new Map())).not.toHaveProperty("photos");
});

it("includes just the most recent plan edits in a bounded conversation", () => {
  const turn: Turn = { role: "assistant", content: "Your plan", plan: {
    learner: "private", weeklyMinutes: 20, goal: { title: "Old", slug: "old" },
  } as NonNullable<Turn["plan"]> };
  const edits = new Map([[turn, { title: "Matrices", slug: "math-linear-algebra", minutes: 40 }]]);
  const user: Turn = { role: "user", content: "Make a plan", makePlan: true };
  const output = chatMessage([...Array(8).fill([user, turn]).flat(), user], edits);
  expect(output.make_plan).toBe(true);
  expect(output.turns).toHaveLength(13);
  expect(output.turns.at(-2)?.content).toContain("Matrices · math-linear-algebra · 40 minutes");
  expect(JSON.stringify(output)).not.toMatch(/private|Old/);
});

it("keeps the selected topic in follow-ups and sends only the current action", () => {
  const first: Turn = { role: "user", content: "Something new", topicRequest: { kind: "browse", exclude: ["old"] } };
  const reply: Turn = { role: "assistant", content: "Pick a topic", selectedTopic: "writing-dialogue", topics: {
    more: true, choices: [
      { title: "Read stories", slug: "reading-theme", subject: "reading", graph: false, reason: "Earlier evidence" },
      { title: "Write dialogue", slug: "writing-dialogue", subject: "writing", graph: false, reason: "Private reason" },
    ],
  } };
  const action: Turn = { role: "user", content: "Play", topicRequest: { kind: "game", slug: "writing-dialogue" } };
  const data = chatMessage([first, reply, action], new Map());
  expect(data.topic_request).toEqual(action.topicRequest);
  expect(data.turns[1].content).toContain("Current selection: Write dialogue");
  expect(JSON.stringify(data)).not.toMatch(/Earlier evidence|Private reason|exclude/);
  expect(chatMessage([first, reply, { role: "user", content: "Why?" }], new Map())).not.toHaveProperty("topic_request");
});

const offered: Turn = { role: "assistant", content: "Pick a topic", topics: { more: true, subject: "math", choices: [
  { title: "Parabolas", slug: "math-quadratics", graph: true, subject: "math", reason: "Try this." },
  { title: "Lines", slug: "math-linear-graphs", graph: true, subject: "math", reason: "Try that." },
] } };

it.each(["Find a topic I haven’t tried", "Can you suggest a new skill?", "Teach me something new", "What can I learn next?"])("recognizes a discovery request – %s", text => {
  expect(chatTopicRequest([], text)).toEqual({ kind: "browse", exclude: [] });
});

it.each(["Help me choose a topic for my essay", "Suggest something to fix my code",
  "What is a new topic sentence?", "Find a new topic for my research", "Explain this new topic",
  "What do you think of my writing?", "Please don't pick another topic", "Give me a game about quadratic functions",
  "Tell me more about this topic", "How do I graph it?"])("leaves tutoring requests alone – %s", text => {
  expect(chatTopicRequest([offered], text)).toBeUndefined();
});

it("respects subject filters and skips previously offered topics on typed follow-ups", () => {
  const exclude = ["math-quadratics", "math-linear-graphs"];
  expect(chatTopicRequest([], "More")).toBeUndefined();
  for (const text of ["Show me more topics", "More please", "Another one", "Find another topic", "What else can I learn?"]) {
    expect(chatTopicRequest([offered, offered], text)).toEqual({ kind: "browse", subject: "math", exclude });
  }
  expect(chatTopicRequest([offered], "Suggest a new topic in science")).toEqual({ kind: "browse", subject: "science", exclude });
  expect(chatTopicRequest([offered], "Explore all subjects")).toEqual({ kind: "browse", exclude });
});

it("keeps the exact activity topic during a quick switch, even if the learner selects another card", () => {
  const change = { ...offered, selectedTopic: "math-linear-graphs" };
  const request: Turn = { role: "user", content: "Game", topicRequest: chatTopicRequest([offered], "Play a game") };
  const reply: Turn = { role: "assistant", content: "Play!", activity: { kind: "game", title: "Squares", rounds: [] } };
  const turns = [change, request, reply];
  expect(activityTopic(turns)?.slug).toBe("math-quadratics");
  expect(chatTopicRequest(turns, "Graph it")).toEqual({ kind: "graph", slug: "math-quadratics" });
  expect(chatTopicRequest([change], "Plan")).toEqual({ kind: "plan", slug: "math-linear-graphs" });
  expect(activityTopic([...turns, { role: "user", content: "Why?" }])).toBeUndefined();
});

it("keeps the retry bank, options and answer keys out of subsequent chat requests", () => {
  const question = { prompt: "First question", options: ["One", "Two"], correctIndex: 0, explanation: "First solution" };
  const turn: Turn = { role: "assistant", content: "Play!", activity: {
    kind: "game", title: "Quiz", rounds: [question, { ...question, prompt: "Second question" }],
  }, retryRounds: [{ ...question, prompt: "Extra prompt" }, { ...question, prompt: "Extra example" }] };
  const message = chatMessage([turn, { role: "user", content: "What next?" }], new Map());
  expect(message.turns[0].content).toContain("First question");
  expect(JSON.stringify(message)).not.toMatch(/Extra|One|Two|First solution|correctIndex|retryRounds/);
});

it("does not send the hidden graph question or answer key to the tutor", () => {
  const turn: Turn = { role: "assistant", content: "Try a graph", activity: {
    kind: "graph", title: "Crossings", instruction: "Slide.", curve: "linear",
    a: 1, b: 0, c: 0, xMin: -2, xMax: 5, step: 1, goalY: 0,
  }, prediction: { prompt: "Hidden prompt", hint: "Hidden hint", answer: 714, unit: "g", explanation: "Hidden solution" } };
  const request = chatMessage([turn, { role: "user", content: "Help" }], new Map());
  expect(request.turns[0].content).toContain("Crossings");
  expect(JSON.stringify(request)).not.toMatch(/Hidden|714|prediction/);
});

it("ties typed activity choices to the assessment card until the learner changes topic", () => {
  const topic = offered.topics!.choices[0];
  const first = chatTopicRequest([], "Play a game", topic);
  expect(first).toEqual({ kind: "game", slug: topic.slug });
  expect(chatTopicRequest([], "Graph it", { ...topic, graph: false })).toBeUndefined();
  const turns: Turn[] = [{ role: "user", content: "Play a game", topicRequest: first },
    { role: "assistant", content: "Ready", activity: { kind: "game", title: "Squares", rounds: [] } }];
  expect(activityTopic(turns, topic)).toBe(topic);
  expect(chatTopicRequest(turns, "Graph it", topic)).toEqual({ kind: "graph", slug: topic.slug });
  expect(chatTopicRequest([...turns, { ...offered, selectedTopic: "math-linear-graphs" }], "Plan", topic))
    .toEqual({ kind: "plan", slug: "math-linear-graphs" });
  expect(chatTopicRequest([...turns, { role: "user", content: "Explain that" }], "Plan", topic)).toBeUndefined();
  expect(chatTopicRequest([], "Explain the graph", topic)).toBeUndefined();
});

it("recognizes spoken play commands for the selected game or one just offered by name", () => {
  const choices = offered.topics!.choices.map((c, i) => ({
    ...c, game: { title: i ? "Power the glow rink" : "Design a skate bowl", rounds: 3 },
  }));
  const card: Turn = { ...offered, topics: { choices, more: false }, selectedTopic: choices[1].slug };
  for (const question of ["Play", "Let's play!", "Start this game", "Can we play a game?", "Play it, please."]) {
    expect(chatTopicRequest([card], question)).toEqual({ kind: "game", slug: choices[1].slug });
  }
  expect(chatTopicRequest([card], "Otto, play design a skate bowl!")).toEqual({ kind: "game", slug: choices[0].slug });
  expect(chatTopicRequest([], "Play", choices[0])).toEqual({ kind: "game", slug: choices[0].slug });
  for (const question of ["Why play this game?", "Play a song", "Play design a skate bowl with new rules", "Don't play"]) {
    expect(chatTopicRequest([card], question)).toBeUndefined();
  }
  expect(chatTopicRequest([offered], "Play")).toBeUndefined();
  expect(chatTopicRequest([card, { role: "assistant", content: "Another subject" }], "Play design a skate bowl")).toBeUndefined();
});
