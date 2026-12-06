export type Collection = "rescue" | "self";

export interface Panel {
  label: string;
  caption: string;
  /** one or more image paths. Multiple = triptych panel */
  img: string[];
  /** CSS object-position */
  pos?: string;
  /** crop zoom (1 = none) */
  zoom?: number;
  /** "final" = shows exactly the scripted action. "reference" = closest available photo, replace with final render */
  status: "final" | "reference";
  camera: string;
  /** prompt for an image generator to create the exact final panel */
  imagePrompt: string;
  /** prompt for one video shot */
  shot: string;
}

export interface Stage {
  id: string;
  num: number; // 1..10
  collection: Collection;
  stageNo: number; // 1..5 inside collection
  title: string;
  subtitle: string;
  panels: Panel[];
  keyPoints: string[];
  warning?: string[];
  voiceOver: string[]; // 4 lines, one per panel
  finalMessage: string;
  swimmerNote?: string;
}

const I = (f: string) => `./img/${f}`;

const SELF_STYLE =
  "ONE swimmer only, no other people anywhere in frame. Same woman (mid-20s, dark hair tied back, black one-piece swimsuit) in every panel. ";
const REAL =
  "Ultra-realistic cinematic sports photograph, professional documentary quality, natural skin tones, realistic water, no text, no logos, no cartoon. ";

export const DISCLAIMER_SELF =
  "Self-rescue skills must be practised under qualified supervision. Self-rescue is not a substitute for supervision, lifeguards or emergency help.";
export const DISCLAIMER_RESCUE =
  "In India call 112 for emergency help. In-water rescues need training and approved equipment.";

export const stages: Stage[] = [
  /* ---------------- COLLECTION A – RESCUE ---------------- */
  {
    id: "call-for-help",
    num: 1,
    collection: "rescue",
    stageNo: 1,
    title: "CALL FOR HELP",
    subtitle: "Notice. Shout. Alert. Call 112.",
    panels: [
      {
        label: "NOTICE",
        caption: "See a swimmer struggling? Stop and watch. Keep your eyes on the person.",
        img: [I("notice.jpg")],
        status: "final",
        camera: "Over-the-shoulder, medium shot",
        imagePrompt: REAL + "Over-the-shoulder shot of a woman on a pool deck noticing a swimmer in distress ahead, face in profile, eyes fixed on the swimmer.",
        shot: "Slow dolly-in over the shoulder of a woman on the pool deck; her head turns and her eyes lock onto a swimmer splashing weakly in the water.",
      },
      {
        label: "SHOUT",
        caption: "Shout loudly: “HELP! Someone is in trouble!” Point to the person.",
        img: [I("shout.jpg")],
        status: "final",
        camera: "Low-angle medium close-up",
        imagePrompt: REAL + "Man at poolside, hands cupped at mouth, shouting for help, pointing at a struggling swimmer in the background.",
        shot: "Handheld low-angle medium close-up: a man cups his hands, shouts, then points firmly towards the swimmer; pool echo, heads turning in the background.",
      },
      {
        label: "ALERT LIFEGUARD",
        caption: "Run to the lifeguard (don’t enter the water). Point to the person and tell them what you saw.",
        img: [I("alert-guard.jpg")],
        status: "final",
        camera: "Wide two-shot",
        imagePrompt: REAL + "Lifeguard in red hurrying toward a bystander who is pointing at the water, indoor pool, wide shot.",
        shot: "Tracking wide shot: the bystander waves and points; a lifeguard in red grabs the rescue tube and sprints along the deck towards the swimmer.",
      },
      {
        label: "CALL 112",
        caption: "Dial 112 – India’s emergency number. Say where you are and what happened.",
        img: [I("s6034783.jpg")],
        status: "reference",
        camera: "Over-hand macro close-up",
        imagePrompt: REAL + "Close-up of a hand holding a smartphone showing 112 Emergency call at a swimming pool, lifeguard attending the swimmer in the blurred background.",
        shot: "Macro rack-focus: thumb presses 1-1-2 on a smartphone, focus pulls to the lifeguard reaching the swimmer in the background.",
      },
    ],
    keyPoints: [
      "Stay on dry ground and keep your eyes on the person.",
      "Shout for help and alert the lifeguard immediately.",
      "Call 112 (India emergency number) – give your location clearly.",
      "Calling early gives trained rescuers more time to act.",
    ],
    voiceOver: [
      "Notice. You see someone struggling in the pool. Stay on the deck and keep watching.",
      "Shout for help, loudly and clearly, and point to the person.",
      "Alert the lifeguard straight away. Do not enter the water.",
      "Call one one two, India's emergency number. Say where you are and what happened.",
    ],
    finalMessage: "Call early. Call loudly. Call 112.",
  },
  {
    id: "reach",
    num: 2,
    collection: "rescue",
    stageNo: 2,
    title: "REACH",
    subtitle: "Help from the edge – without entering the water.",
    panels: [
      {
        label: "STAY OUTSIDE",
        caption: "Stay on the deck. Kneel or lie low and keep a firm grip on something solid.",
        img: [I("notice.jpg")],
        pos: "30% 50%",
        zoom: 1.15,
        status: "reference",
        camera: "Wide, deck-level",
        imagePrompt: REAL + "Adult staying on the dry pool deck, feet well back from the edge, assessing a swimmer in the water a few metres away.",
        shot: "Wide deck-level shot: rescuer stops short of the edge, lowers their centre of gravity and plants one hand on a rail.",
      },
      {
        label: "FIND A LONG OBJECT",
        caption: "Find a long, strong object: a rescue pole, pool hook, long towel or stick.",
        img: [I("reach-extend.jpg")],
        pos: "20% 60%",
        zoom: 1.9,
        status: "reference",
        camera: "Close-up on hands and equipment",
        imagePrompt: REAL + "Close-up of hands lifting a long white rescue pole with a blue hook from wall brackets at a swimming pool.",
        shot: "Close-up: hands lift a long rescue pole off its wall brackets; the camera tilts to show the pole’s full length.",
      },
      {
        label: "EXTEND IT",
        caption: "Lie low, brace yourself and extend the object. Keep talking: “Grab it!”",
        img: [I("reach-extend.jpg")],
        status: "final",
        camera: "Side-on, water-level wide shot",
        imagePrompt: REAL + "Man lying braced on the pool deck extending a long pole to a swimmer in difficulty.",
        shot: "Side-on wide shot: the rescuer lies flat, slides the pole over the water; the swimmer’s hand reaches for the tip.",
      },
      {
        label: "PULL TO SAFETY",
        caption: "When they hold on, pull slowly to the edge. Stay low – never lean in.",
        img: [I("reach-extend.jpg")],
        pos: "85% 60%",
        zoom: 2.0,
        status: "reference",
        camera: "Close-up on grip and edge",
        imagePrompt: REAL + "Swimmer gripping the end of a rescue pole and being steadily pulled to the pool wall while the rescuer stays on the deck.",
        shot: "Close-up: swimmer’s hand grips the pole, rescuer pulls steadily; swimmer reaches the wall and grabs the gutter.",
      },
    ],
    keyPoints: [
      "Keep your body outside the water, low and braced.",
      "Use a long, strong object – extend it to the person.",
      "Talk calmly and tell them to hold on tight.",
      "Pull slowly to the edge. Keep calling for help.",
    ],
    voiceOver: [
      "Reach. Stay outside the water, low and steady.",
      "Find something long and strong, like a rescue pole.",
      "Extend it towards the person and tell them to grab hold.",
      "When they hold on, pull slowly to safety, without ever entering the water.",
    ],
    finalMessage: "Reach from the edge. Stay out of the water.",
  },
  {
    id: "throw",
    num: 3,
    collection: "rescue",
    stageNo: 3,
    title: "THROW",
    subtitle: "Throw floatation. Keep your feet on the deck.",
    panels: [
      {
        label: "IDENTIFY FLOTATION",
        caption: "Spot the floatation equipment: look for the orange lifebuoy on the pool wall.",
        img: [I("s18090675.jpg")],
        status: "reference",
        camera: "Medium side profile",
        imagePrompt: REAL + "Person on a pool deck turning to look at an orange lifebuoy ring mounted on the wall.",
        shot: "Medium profile: the person scans along the wall, eyes settle on the orange ring; camera pushes in.",
      },
      {
        label: "PICK UP LIFEBUOY",
        caption: "Pick up the orange lifebuoy (life ring). Hold the rope end firmly.",
        img: [I("s18090670.jpg")],
        status: "reference",
        camera: "Medium, eye-level",
        imagePrompt: REAL + "Person lifting an orange lifebuoy ring with rope off its hook, other hand holding the rope end.",
        shot: "Medium shot: the person lifts the orange lifebuoy off its hook and secures the rope end under a foot.",
      },
      {
        label: "THROW",
        caption: "Throw it just beyond the person so the rope can be pulled back towards them.",
        img: [I("throw-ring.jpg")],
        status: "final",
        camera: "Low side angle, freeze-motion",
        imagePrompt: REAL + "Woman throwing an orange lifebuoy ring in an arc to a swimmer in the water.",
        shot: "Low side angle, 120fps slow motion: orange lifebuoy arcs through the air, lands beside the swimmer with a splash.",
      },
      {
        label: "ENCOURAGE & HOLD",
        caption: "Tell them: “Hold on! Help is coming!” Keep them calm until the lifeguard arrives.",
        img: [I("throw-ring.jpg")],
        pos: "90% 95%",
        zoom: 2.4,
        status: "reference",
        camera: "Water-level close-up",
        imagePrompt: REAL + "Swimmer holding an orange lifebuoy with both arms, face calm, looking at the rescuer on the deck.",
        shot: "Water-level close-up: swimmer clutches the orange ring, breath settles; rescuer’s voice off-screen: ‘Hold on, help is coming.’",
      },
    ],
    keyPoints: [
      "Use an orange lifebuoy or other floating aid – never a swimming pull buoy.",
      "Throw beyond the person, then gently pull in on the rope.",
      "Keep your feet on the deck. Call for help.",
      "Encourage them to hold on until trained help arrives.",
    ],
    voiceOver: [
      "Throw. First, look for floatation equipment, such as the orange lifebuoy.",
      "Pick up the lifebuoy and hold the rope firmly.",
      "Throw it just beyond the person, so they can reach it.",
      "Encourage them to hold on while help arrives.",
    ],
    finalMessage: "Throw floatation. Don’t go in.",
  },
  {
    id: "emergency-rescue",
    num: 4,
    collection: "rescue",
    stageNo: 4,
    title: "EMERGENCY RESCUE",
    subtitle: "Trained, equipped lifeguards only.",
    panels: [
      {
        label: "RECOGNISE & RESPOND",
        caption: "The lifeguard spots the emergency, blows the whistle and takes the rescue tube.",
        img: [I("alert-guard.jpg")],
        pos: "85% 40%",
        zoom: 1.5,
        status: "reference",
        camera: "Medium tracking",
        imagePrompt: REAL + "Lifeguard in red grabbing a rescue tube and whistle, running along the pool deck towards a swimmer in trouble.",
        shot: "Medium tracking: lifeguard hears the alert, grabs the tube and whistle, and sprints along the deck.",
      },
      {
        label: "ENTER & APPROACH",
        caption: "Enters safely with the rescue tube and swims fast, head up, eyes on the person.",
        img: [I("rescue-guard.jpg")],
        status: "final",
        camera: "Water-level tracking shot",
        imagePrompt: REAL + "Lifeguard swimming to a tired swimmer towing a red rescue tube with strap across the chest.",
        shot: "Water-level tracking: the lifeguard swims head-up with the rescue tube trailing behind, wake spreading.",
      },
      {
        label: "SUPPORT WITH TUBE",
        caption: "Puts the rescue tube between them and the person, talks calmly and supports them.",
        img: [I("rescue-guard.jpg")],
        pos: "60% 55%",
        zoom: 1.7,
        status: "reference",
        camera: "Close two-shot",
        imagePrompt: REAL + "Lifeguard offering the rescue tube to a tired swimmer, who rests their arms on it; calm eye contact.",
        shot: "Close two-shot: the lifeguard pushes the tube to the swimmer who wraps arms over it; lifeguard speaks calmly.",
      },
      {
        label: "TOW TO SAFETY",
        caption: "Tows the person to the edge, helps them out and calls for medical care.",
        img: [I("rescue-exit.jpg")],
        status: "final",
        camera: "Wide, pool-edge",
        imagePrompt: REAL + "Lifeguard helping a conscious tired swimmer up onto the pool edge with a rescue tube beside them.",
        shot: "Wide pool-edge shot: lifeguard tows the swimmer to the wall; teammate on the deck helps them out and checks on them.",
      },
    ],
    keyPoints: [
      "Only trained and authorised rescuers perform in-water rescues.",
      "Rescuers use approved flotation equipment, such as a rescue tube.",
      "Keep talking to the person to keep them calm.",
      "Medical help is called for every serious incident.",
    ],
    warning: ["In-water rescue is for trained and equipped lifeguards only."],
    voiceOver: [
      "A trained lifeguard recognises the emergency and responds immediately with a rescue tube.",
      "The lifeguard enters safely and swims to the person, eyes on them all the time.",
      "The rescue tube is placed between them, and the person is supported and reassured.",
      "The lifeguard tows them to the edge, helps them out, and medical help is called.",
    ],
    finalMessage: "In-water rescues are for trained rescuers only.",
  },
  {
    id: "dont-be-a-hero",
    num: 5,
    collection: "rescue",
    stageNo: 5,
    title: "DON’T BE A HERO",
    subtitle: "A second victim helps nobody.",
    panels: [
      {
        label: "BYSTANDER NOTICES",
        caption: "A bystander sees someone in danger. The first urge is to jump in.",
        img: [I("shout.jpg")],
        status: "reference",
        camera: "Medium close-up",
        imagePrompt: REAL + "Bystander at pool edge about to step in, torn expression, struggling swimmer behind.",
        shot: "Medium close-up: the bystander kicks off shoes and steps to the edge, hesitating.",
      },
      {
        label: "THE RISK",
        caption: "An untrained person in the water has no equipment and is at risk too.",
        img: [I("hero-grab.jpg")],
        pos: "78% 40%",
        zoom: 1.6,
        status: "reference",
        camera: "Water-level close-up",
        imagePrompt: REAL + "Untrained person in street clothes who has jumped in, wet clothes weighing them down, alarmed expression.",
        shot: "Water-level close-up: clothes drag, the bystander’s eyes widen as the casualty reaches them.",
      },
      {
        label: "THEY GRAB YOU",
        caption: "A panicking person can grab and pull the rescuer down. Now there are TWO victims.",
        img: [I("hero-grab.jpg")],
        status: "final",
        camera: "Water-level two-shot",
        imagePrompt: REAL + "Panicking swimmer clinging onto an untrained rescuer in street clothes.",
        shot: "Water-level two-shot: the panicking person clings to the bystander; both struggle and splash.",
      },
      {
        label: "CALL · REACH · THROW",
        caption: "The safer choice: CALL for help, REACH with a pole, THROW floatation.",
        img: [I("s6034783.jpg"), I("reach-extend.jpg"), I("throw-ring.jpg")],
        status: "final",
        camera: "Triptych montage",
        imagePrompt: REAL + "Three-shot montage: calling 112, reaching with a pole, throwing a lifebuoy.",
        shot: "Match-cut montage: phone dialling 112 → pole extended from deck → lifebuoy thrown; all from dry ground.",
      },
    ],
    keyPoints: [
      "Stay out of the water unless you are trained and equipped.",
      "CALL for help · REACH with an object · THROW floatation.",
      "A panicking person may grab and pull you under.",
      "Your best action is a fast call and a safe reach or throw.",
    ],
    warning: [
      "Do NOT enter the water to rescue someone unless trained and equipped.",
      "Even a strong swimmer can become a second victim.",
    ],
    voiceOver: [
      "A bystander sees someone in danger. The first urge is to jump in.",
      "But an untrained person in the water is at risk too.",
      "A panicking person can grab the rescuer, and now there are two people in danger.",
      "The safer choice: call for help, reach, or throw. Even a strong swimmer can become a second victim.",
    ],
    finalMessage: "Do NOT enter the water unless trained and equipped.",
  },

  /* ---------------- COLLECTION B – SELF-RESCUE ---------------- */
  {
    id: "stay-calm",
    num: 6,
    collection: "self",
    stageNo: 1,
    title: "STAY CALM",
    subtitle: "Panic wastes energy. Calm saves it.",
    swimmerNote: "One swimmer only – same woman, same black swimsuit in all four panels.",
    panels: [
      {
        label: "PANIC",
        caption: "Struggling, splashing and grabbing at the wall? That uses up energy fast.",
        img: [I("panic.jpg")],
        status: "final",
        camera: "Water-level close-up",
        imagePrompt: SELF_STYLE + REAL + "Swimmer panicking, splashing, grabbing for the pool edge.",
        shot: "Water-level close-up: frantic arms, spray flying, eyes wide, one hand clawing at the pool edge.",
      },
      {
        label: "RECOGNISE",
        caption: "Realise it: frantic movement wastes energy. Pause for a moment.",
        img: [I("panic.jpg")],
        pos: "55% 25%",
        zoom: 1.9,
        status: "reference",
        camera: "Tight face close-up",
        imagePrompt: SELF_STYLE + REAL + "Close-up of the swimmer’s face as the realisation arrives; eyes narrowing, pausing mid-movement, water dripping.",
        shot: "Tight face close-up: eyes widen, then focus; the thrashing stops; one slow blink.",
      },
      {
        label: "CONTROL",
        caption: "Slow your arms and legs. Hold something steady if you can. Take control.",
        img: [I("s14464900.jpg")],
        status: "reference",
        camera: "High-angle, ladder view",
        imagePrompt: SELF_STYLE + REAL + "Swimmer holding the pool ladder rails with both hands, shoulders dropping, steady breathing.",
        shot: "High-angle: swimmer grips the ladder, shoulders drop, movement slows to still, steady eyes.",
      },
      {
        label: "STAY CALM",
        caption: "Breathe slowly and relax. You are ready to float.",
        img: [I("breathe-out.jpg")],
        status: "final",
        camera: "Half-above, half-below water line",
        imagePrompt: SELF_STYLE + REAL + "Swimmer calm, face relaxed, ready to float, shot at the water line.",
        shot: "Split-level shot at the water line: calm face, gentle breath, body beginning to float.",
      },
    ],
    keyPoints: [
      "Stop and think – panic wastes energy.",
      "Slow down your movements and breathe slowly.",
      "Calm first, then float.",
      "Practise under qualified supervision.",
    ],
    voiceOver: [
      "Panic. Splashing and grabbing wastes your energy.",
      "Recognise it. Frantic movement will not help. Pause.",
      "Take control. Slow your arms and legs.",
      "Stay calm. Breathe slowly and get ready to float.",
    ],
    finalMessage: "Stay calm. Calm saves energy.",
  },
  {
    id: "float-on-your-back",
    num: 7,
    collection: "self",
    stageNo: 2,
    title: "FLOAT ON YOUR BACK",
    subtitle: "Open up, lean back, let the water hold you.",
    swimmerNote: "One swimmer only – same woman, same black swimsuit in all four panels.",
    panels: [
      {
        label: "PREPARE",
        caption: "Open your arms wide at the surface. Keep your head up and look ahead.",
        img: [I("s14464900.jpg")],
        status: "reference",
        camera: "Front-on, chest-deep",
        imagePrompt: SELF_STYLE + REAL + "Swimmer chest-deep, arms opened wide at the water surface, head up, looking ahead.",
        shot: "Front-on, chest-deep: arms open wide on the surface, chin level, steady gaze.",
      },
      {
        label: "LEAN BACK",
        caption: "Gently lean back. Ears in the water, chin slightly up. Move slowly.",
        img: [I("s14464901.jpg")],
        pos: "60% 40%",
        zoom: 1.4,
        status: "reference",
        camera: "Side-on three-quarter",
        imagePrompt: SELF_STYLE + REAL + "Swimmer leaning back, arms open, hips rising, ears entering the water.",
        shot: "Side-on three-quarter: shoulders and head tip back, ears submerge, hips begin to rise.",
      },
      {
        label: "FLOAT",
        caption: "Body slowly becomes level. Legs rise and stay soft and relaxed.",
        img: [I("s14464901.jpg")],
        status: "final",
        camera: "High-angle wide",
        imagePrompt: SELF_STYLE + REAL + "Swimmer’s body becoming horizontal on her back, legs rising, arms open, high-angle wide shot.",
        shot: "High-angle wide: legs float up, body levels out, ripples settling around her.",
      },
      {
        label: "STABLE FLOAT",
        caption: "Relax. Arms open, belly up, breathing easily. Stay steady.",
        img: [I("breathe-out.jpg")],
        status: "reference",
        camera: "Half-above, half-below water line",
        imagePrompt: SELF_STYLE + REAL + "Swimmer in a relaxed, stable back float, arms wide, face calm.",
        shot: "Split-level: perfectly still back float, arms wide, water sparkling around her.",
      },
    ],
    keyPoints: [
      "Open your arms and lean back slowly.",
      "Keep your body relaxed and level.",
      "Your lungs help you float – breathe slowly.",
      "Learn and practise under qualified supervision.",
    ],
    voiceOver: [
      "Prepare. Open your arms wide.",
      "Lean back gently, ears in the water.",
      "Float. Your body slowly becomes level.",
      "A stable, relaxed float. Stay steady.",
    ],
    finalMessage: "Float. Let the water support you.",
  },
  {
    id: "breathe-and-rest",
    num: 8,
    collection: "self",
    stageNo: 3,
    title: "BREATHE & REST",
    subtitle: "The Aqua Slash breathing lesson.",
    swimmerNote:
      "One swimmer only. This is the technique taught in the Aqua Slash lesson – it is not presented as a universal breathing rule for all swimmers.",
    panels: [
      {
        label: "GET STABLE",
        caption: "Settle into a steady back float. Arms open, body level.",
        img: [I("s14464901.jpg")],
        status: "reference",
        camera: "High-angle wide",
        imagePrompt: SELF_STYLE + REAL + "Swimmer in stable back float, high-angle wide.",
        shot: "High-angle wide: she settles into a stable float; ripples fade.",
      },
      {
        label: "BREATHE OUT",
        caption: "Aqua Slash lesson: breathe OUT slowly through your nose.",
        img: [I("breathe-out.jpg")],
        status: "final",
        camera: "Split-level close-up",
        imagePrompt: SELF_STYLE + REAL + "Bubbles rising from her nose as she breathes out, half above, half below water.",
        shot: "Split-level close-up: a stream of fine bubbles leaves her nose, chest falls gently.",
      },
      {
        label: "BREATHE IN",
        caption: "Then breathe IN gently through your mouth.",
        img: [I("s14464901.jpg")],
        pos: "75% 35%",
        zoom: 2.1,
        status: "reference",
        camera: "Face close-up from above",
        imagePrompt: SELF_STYLE + REAL + "Face close-up from above: lips slightly open, drawing a calm breath in through the mouth, chest rising.",
        shot: "Close-up from above: lips part, she draws a calm breath in; chest rises and the float lifts slightly.",
      },
      {
        label: "REST & SAVE ENERGY",
        caption: "Rest in your float. Slow, easy breaths save energy.",
        img: [I("breathe-out.jpg")],
        pos: "50% 45%",
        zoom: 1.2,
        status: "reference",
        camera: "Slow wide drift",
        imagePrompt: SELF_STYLE + REAL + "Swimmer resting, relaxed back float, peaceful face.",
        shot: "Slow wide drift: she rests; the camera glides away across sparkling water.",
      },
    ],
    keyPoints: [
      "Aqua Slash lesson: breathe out through the nose, in through the mouth.",
      "Slow, easy breaths keep you relaxed.",
      "This is a lesson technique – not a rule for every swimmer.",
      "Rest. Saving energy gives you time to think.",
    ],
    voiceOver: [
      "Get stable. Settle into a steady float.",
      "In the Aqua Slash lesson, you breathe out slowly through the nose.",
      "Then breathe in gently through the mouth.",
      "Rest and save your energy.",
    ],
    finalMessage: "Breathe. Rest. Save energy.",
  },
  {
    id: "move-to-safety",
    num: 9,
    collection: "self",
    stageNo: 4,
    title: "MOVE TO SAFETY",
    subtitle: "Choose the nearest exit and go there with purpose.",
    swimmerNote: "One swimmer only. Panels must show real movement – never the same float repeated.",
    panels: [
      {
        label: "IDENTIFY",
        caption: "Look around. Find the nearest safe exit: the pool edge or steps.",
        img: [I("s14464901.jpg")],
        pos: "70% 35%",
        zoom: 1.8,
        status: "reference",
        camera: "Over-the-shoulder, head turned",
        imagePrompt: SELF_STYLE + REAL + "Swimmer turns her head to look across the pool toward the nearest wall and steps; eyes fixed on the exit.",
        shot: "Over-the-shoulder: she turns her head, scans, then locks her eyes on the pool edge.",
      },
      {
        label: "MOVE",
        caption: "Swim or kick towards the edge in slow, steady strokes. Eyes on the exit.",
        img: [I("s4045131.jpg")],
        status: "reference",
        camera: "Side tracking at water level",
        imagePrompt: SELF_STYLE + REAL + "Swimmer moving with calm, steady strokes toward the pool edge, side tracking shot.",
        shot: "Side tracking at water level: slow, efficient strokes carry her steadily towards the wall.",
      },
      {
        label: "REACH",
        caption: "Stretch one arm out to the pool edge.",
        img: [I("panic.jpg")],
        pos: "85% 70%",
        zoom: 1.5,
        status: "reference",
        camera: "Low front-three-quarter",
        imagePrompt: SELF_STYLE + REAL + "Swimmer extending one arm, fingers about to touch the pool edge; face determined.",
        shot: "Low front-three-quarter: arm extends, fingers close on the pool edge.",
      },
      {
        label: "HOLD",
        caption: "Hold the edge securely. Rest there before you get out.",
        img: [I("s40419334.jpg")],
        status: "reference",
        camera: "Side medium at pool edge",
        imagePrompt: SELF_STYLE + REAL + "Swimmer securely holding the pool edge with both forearms, resting.",
        shot: "Side medium: both hands lock onto the edge; shoulders drop; slow breathing.",
      },
    ],
    keyPoints: [
      "Look for the nearest safe exit first.",
      "Move slowly and steadily – no rushing.",
      "Stop and rest on the way if you need to.",
      "Hold the edge firmly before exiting.",
    ],
    voiceOver: [
      "Identify. Look for the nearest safe exit.",
      "Move steadily towards the pool edge or steps.",
      "Reach one arm out to the edge.",
      "Hold the edge securely, and rest.",
    ],
    finalMessage: "Nearest exit. Slow and steady.",
  },
  {
    id: "get-out-safely",
    num: 10,
    collection: "self",
    stageNo: 5,
    title: "GET OUT SAFELY",
    subtitle: "Use the ladder. Watch every step.",
    swimmerNote: "One swimmer only. Climbing in panel 3 and normal sitting in panel 4 – no floating pose repeated.",
    panels: [
      {
        label: "APPROACH",
        caption: "Move to the ladder or steps, head forward and eyes on the ladder.",
        img: [I("s40139108.jpg")],
        status: "reference",
        camera: "Front-on, water level",
        imagePrompt: SELF_STYLE + REAL + "Swimmer approaching the pool ladder, eyes on the ladder rails.",
        shot: "Front-on at water level: swimmer glides to the ladder, eyes on the rails.",
      },
      {
        label: "HOLD & POSITION",
        caption: "Hold both ladder rails firmly. Place your feet on the bottom rung.",
        img: [I("s40139108.jpg")],
        pos: "50% 90%",
        zoom: 1.7,
        status: "reference",
        camera: "Close-up on hands and rails",
        imagePrompt: SELF_STYLE + REAL + "Both hands gripping the ladder rails, feet finding the lowest rung underwater.",
        shot: "Close-up: both hands grip the ladder rails; underwater cutaway: one foot finds the first rung.",
      },
      {
        label: "CLIMB",
        caption: "Climb one step at a time: one foot on the rung, then the other foot up. Watch your feet.",
        img: [I("s40141087.jpg")],
        status: "reference",
        camera: "Side medium, slightly high",
        imagePrompt: SELF_STYLE + REAL + "Swimmer climbing out of the pool on the ladder: one foot planted on a rung, other leg rising, both hands on the rails, eyes looking down at the ladder to watch the movement.",
        shot: "Side medium: one foot on the rung, other foot rising; hands pull on the rails; eyes track down to the rungs.",
      },
      {
        label: "REST",
        caption: "Sit on the deck – head straight, eyes open, breathing comfortably.",
        img: [I("s18167927.jpg")],
        status: "reference",
        camera: "Wide, eye-level",
        imagePrompt: SELF_STYLE + REAL + "Swimmer sitting normally on the pool deck, back upright, head straight, eyes open, breathing comfortably.",
        shot: "Wide eye-level: swimmer sits on the deck, back upright, head straight; slow, easy breaths.",
      },
    ],
    keyPoints: [
      "Hold both ladder rails firmly.",
      "Climb one step at a time and watch your feet.",
      "Sit on the deck and rest until you feel steady.",
      "Tell the lifeguard or an adult what happened.",
    ],
    voiceOver: [
      "Approach the ladder with your eyes on it.",
      "Hold both rails firmly and position your feet.",
      "Climb one step at a time. Watch your feet.",
      "Sit on the deck, head straight, and rest comfortably.",
    ],
    finalMessage: "One step at a time. Then rest.",
  },
];

export const rescue = stages.filter((s) => s.collection === "rescue");
export const selfRescue = stages.filter((s) => s.collection === "self");

export function videoPrompt(s: Stage): string {
  const lines = [
    `AQUA SLASH – ${s.collection === "rescue" ? "RESCUE" : "SELF-RESCUE"} STAGE ${s.stageNo}: ${s.title}`,
    `Format: 16:9 landscape, 4K preferred (1080p minimum), 24fps, 12–18 seconds. Ultra-realistic cinematic documentary look, real human subjects, natural body movement, realistic water physics, professional lighting. No cartoon, no flat vector, no clipart.`,
    `Palette/branding: deep blue, bright blue, white, yellow, red. Aqua Slash logo lower-right, tagline “ONE DROP AT A TIME.”, on-screen stage title, readable subtitles.`,
    s.collection === "self"
      ? `CONTINUITY: ONE swimmer only – no second swimmer, lifeguard, rescuer or bystander. Keep the same swimmer identity and swimwear in every shot.`
      : `SAFETY: never depict unsafe rescue as recommended behaviour. Only trained, equipped lifeguards enter the water.`,
    ``,
    `OPENING (0–2.5s): Cinematic wide shot of a clean swimming pool, light caustics, title “${s.title}”.`,
    ...s.panels.map((p, i) => `SHOT ${i + 1} – ${p.label} (${p.camera}): ${p.shot}`),
    `FINAL MESSAGE (last 3s): “${s.finalMessage}” + Aqua Slash logo + ${s.collection === "rescue" ? "Call 112" : "practise under qualified supervision"}.`,
    ``,
    `VOICE-OVER (calm, clear, professional): ${s.voiceOver.join(" ")}`,
    `AUDIO: soft instrumental underscore well below the narration.`,
  ];
  return lines.join("\n");
}
