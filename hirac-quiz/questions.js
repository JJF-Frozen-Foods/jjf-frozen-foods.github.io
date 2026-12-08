// JJF HIRAC Quiz: question bank, shared by the quiz and the admin page.
const QUESTIONS = [
  {
    id: "q1",
    prompt: "What does HIRAC stand for?",
    options: [
      { id: "a", text: "Hazard Inspection, Risk Analysis and Correction" },
      { id: "b", text: "Hazard Identification, Risk Assessment and Control" },
      { id: "c", text: "Health Investigation, Risk Audit and Compliance" },
      { id: "d", text: "Hazard Identification, Risk Avoidance and Certification" }
    ],
    answer: "b",
    explanation: "HIRAC means Hazard Identification, Risk Assessment and Control. The three steps match the three column groups on a HIRAC form.",
    ok: "Good start.",
    bad: "Not quite."
  },
  {
    id: "q2",
    prompt: "Under DOLE's guidance on DO 198-18, what does JJF's own HIRAC decide besides its control measures?",
    options: [
      { id: "a", text: "JJF's NMIS accreditation category" },
      { id: "b", text: "The DENR water class of JJF's discharge" },
      { id: "c", text: "JJF's risk classification (low, medium or high), which together with headcount sets the minimum number of safety officers, OH personnel and medical facilities" },
      { id: "d", text: "The minimum wage for cold storage workers" }
    ],
    answer: "c",
    explanation: "DOLE Labor Advisory 04-19 says each establishment sets its own risk level from its HIRAC. That level and the number of workers then set how many safety officers, OH personnel and medical facilities it needs at minimum.",
    hint: "Think about how many safety officers a company needs.",
    ok: "Exactly right.",
    bad: "Not this one."
  },
  {
    id: "q3",
    prompt: "Ice has built up on the floor at a cold room door. In HIRAC terms, the ice itself is a…",
    options: [
      { id: "a", text: "Risk" },
      { id: "b", text: "Hazard" },
      { id: "c", text: "Control" },
      { id: "d", text: "Incident" }
    ],
    answer: "b",
    explanation: "A hazard is anything that could cause harm. The risk is how likely someone is to slip on the ice and how badly they would be hurt.",
    ok: "Correct.",
    bad: "Close, but no."
  },
  {
    id: "q4",
    prompt: "Workers spend long periods inside JJF's sub-zero cold rooms. What type of hazard is the cold?",
    options: [
      { id: "a", text: "Chemical" },
      { id: "b", text: "Biological" },
      { id: "c", text: "Physical" },
      { id: "d", text: "Ergonomic" }
    ],
    answer: "c",
    explanation: "Extreme temperatures are physical hazards, like noise, vibration and poor lighting. Cold stress can lead to hypothermia and frostbite.",
    ok: "That's it.",
    bad: "Not quite."
  },
  {
    id: "q5",
    prompt: "A HIRAC form splits hazards into Safety Hazards and Health Hazards. Which JJF hazard goes under Health Hazards?",
    options: [
      { id: "a", text: "Wet floor in the meat-washing area" },
      { id: "b", text: "Pallets of boxes stacked too high" },
      { id: "c", text: "A truck reversing at the receiving area" },
      { id: "d", text: "Lifting heavy meat boxes over and over (back and joint pain)" }
    ],
    answer: "d",
    explanation: "Safety hazards cause sudden injuries such as slips, falling loads or being struck. Health hazards cause harm over time. Strain from lifting boxes builds up over weeks and months, so it is a health hazard.",
    hint: "Which harm builds up slowly instead of happening all at once?",
    ok: "Right.",
    bad: "Not this one."
  },
  {
    id: "q6",
    prompt: "A fluorescent lamp breaks in the warehouse. What type of hazard is the main concern?",
    options: [
      { id: "a", text: "Chemical (mercury vapor)" },
      { id: "b", text: "Biological" },
      { id: "c", text: "Ergonomic" },
      { id: "d", text: "Psychosocial" }
    ],
    answer: "a",
    explanation: "Fluorescent lamps contain mercury, and a broken one releases mercury vapor, which is a chemical hazard. JJF's broken-lamp SOP covers the safe cleanup.",
    ok: "Spot on.",
    bad: "Not quite."
  },
  {
    id: "q7",
    prompt: "On the 3×3 risk matrix (see Quick reference on the home screen), slipping on the wet floor in the meat-washing area is rated Likelihood 3 and Severity 2. What are the risk score and level?",
    options: [
      { id: "a", text: "5, MEDIUM" },
      { id: "b", text: "6, MEDIUM" },
      { id: "c", text: "6, HIGH" },
      { id: "d", text: "9, HIGH" }
    ],
    answer: "b",
    explanation: "Risk = Likelihood × Severity, so 3 × 2 = 6. On this matrix, 1–3 is LOW, 4–6 is MEDIUM and 9 is HIGH.",
    hint: "Multiply. Don't add.",
    ok: "Correct math.",
    bad: "Check the formula."
  },
  {
    id: "q8",
    prompt: "Using the due dates in the Quick reference, how soon must the controls for a HIGH-risk hazard be in place?",
    options: [
      { id: "a", text: "Within 1–7 days" },
      { id: "b", text: "Within 1–15 days" },
      { id: "c", text: "Within 1–30 days" },
      { id: "d", text: "At the next annual review" }
    ],
    answer: "a",
    explanation: "The due-date guide is HIGH within 1–7 days, MEDIUM within 1–15 days and LOW within 1–30 days.",
    ok: "Yes.",
    bad: "Not quite."
  },
  {
    id: "q9",
    prompt: "Which control best protects a worker from being locked inside a cold room by accident?",
    options: [
      { id: "a", text: "A thermal jacket and gloves" },
      { id: "b", text: "A sign saying \"Check inside before closing\"" },
      { id: "c", text: "An inside door-release handle and an alarm button inside the room" },
      { id: "d", text: "Reminding workers about it at toolbox meetings" }
    ],
    answer: "c",
    explanation: "The release handle and alarm are engineering controls. They work even when someone forgets to check, so they rank above signs and reminders (administrative controls) and above PPE.",
    ok: "Strong choice.",
    bad: "Not the strongest option."
  },
  {
    id: "q10",
    prompt: "Scheduled warm-up breaks for cold room workers are what kind of control?",
    options: [
      { id: "a", text: "Engineering" },
      { id: "b", text: "Administrative" },
      { id: "c", text: "PPE" },
      { id: "d", text: "Elimination" }
    ],
    answer: "b",
    explanation: "Changing how or how long people work (schedules, rotation, rest breaks) is an administrative control. The hazard stays the same, but exposure goes down.",
    ok: "Correct.",
    bad: "Not quite."
  },
  {
    id: "q11",
    prompt: "What is the correct order of the hierarchy of controls, from most to least effective?",
    options: [
      { id: "a", text: "PPE → Administrative → Engineering → Substitution → Elimination" },
      { id: "b", text: "Engineering → Elimination → Substitution → PPE → Administrative" },
      { id: "c", text: "Elimination → Substitution → Engineering → Administrative → PPE" },
      { id: "d", text: "Substitution → Elimination → Administrative → Engineering → PPE" }
    ],
    answer: "c",
    explanation: "Removing the hazard (elimination) works best. PPE is the last line of defense because it only protects the person wearing it, and only when it's worn correctly.",
    ok: "Textbook.",
    bad: "Not the right order."
  },
  {
    id: "q12",
    prompt: "Compliance checks product temperature with the IR gun at the truck's rear door. What is the biggest hazard to that person?",
    options: [
      { id: "a", text: "Radiation from the IR thermometer" },
      { id: "b", text: "Being struck or pinned if the truck moves or reverses" },
      { id: "c", text: "Noise from the reefer unit" },
      { id: "d", text: "Cold burns from the thermometer" }
    ],
    answer: "b",
    explanation: "Standing behind a truck puts you in its path. Typical controls are engine off, parking brake on, wheel chocks and a spotter before anyone works at the rear. An IR thermometer only reads heat and gives off nothing harmful.",
    ok: "Right.",
    bad: "Think about where you're standing."
  },
  {
    id: "q13",
    prompt: "JJF's refrigeration doesn't use ammonia. If a Freon-type (halocarbon) refrigerant leaks into a closed cold room, what is the main danger?",
    options: [
      { id: "a", text: "None, because only ammonia refrigerants are dangerous" },
      { id: "b", text: "Suffocation, because the gas pushes out oxygen and collects near the floor" },
      { id: "c", text: "Radiation exposure" },
      { id: "d", text: "Damage to the products only" }
    ],
    answer: "b",
    explanation: "Most halocarbon refrigerants are heavier than air, so a leak in a closed room can push out oxygen near the floor. Some newer refrigerants are also flammable, so confirm JJF's actual refrigerant from the unit nameplates before you rate this risk.",
    ok: "Correct.",
    bad: "Not quite."
  },
  {
    id: "q14",
    prompt: "Who should be involved in identifying the hazards of pallet stacking in JJF's cold rooms?",
    options: [
      { id: "a", text: "Only the safety officer" },
      { id: "b", text: "Only management" },
      { id: "c", text: "The warehouse helpers who do the stacking, with the safety officer and their supervisor" },
      { id: "d", text: "Only the DOLE inspector" }
    ],
    answer: "c",
    explanation: "The people who do the task know its real hazards and shortcuts best. Involving them makes the HIRAC accurate, and they are more likely to follow controls they helped decide on.",
    ok: "Exactly.",
    bad: "Not this one."
  },
  {
    id: "q15",
    prompt: "Besides the regular schedule, when should JJF review its HIRAC?",
    options: [
      { id: "a", text: "Only when DOLE comes to inspect" },
      { id: "b", text: "Only once a year, no matter what happens" },
      { id: "c", text: "After an accident or near miss, or when a task, process or piece of equipment changes" },
      { id: "d", text: "Only when an employee files a complaint" }
    ],
    answer: "c",
    explanation: "HIRAC is a living document. An incident shows the controls didn't work, and a change brings new hazards. For example, if JJF's meat cutting starts running regularly, it needs a fresh assessment.",
    ok: "Well done.",
    bad: "Not quite."
  }
];
